---
id: spring-bean-scopes
title: A prototype-scoped `PdfRenderer` injected into a singleton keeps reusing one instance, yet a `@RequestScope` bean injected the same way gives each request its own. Why the difference?
alsoAsked: How do you inject a shorter-lived bean, such as a prototype or request-scoped bean, into a singleton?
followUps:
  - q: Why does a prototype bean's `@PreDestroy` method never run?
    a: >-
      The container creates a prototype, injects it, runs its init callbacks and hands it over, then forgets it. It
      keeps no reference, so it cannot call destroy callbacks when the context closes. If a prototype holds a resource
      such as a file handle or a connection, the code that asked for it must close it, for example by making it
      `AutoCloseable` and using try-with-resources.
  - q: An `@Async` method reads a request-scoped bean and fails with "No thread-bound request found". Why?
    a: >-
      The scoped proxy finds the current instance through `RequestContextHolder`, which is bound to the thread that is
      handling the request. The async method runs on an executor thread with no request attached. Copy the values you
      need into the task's arguments before handing it off; a `TaskDecorator` can also copy context to the worker
      thread, but plain arguments are clearer and survive the request finishing first.
  - q: When would you pick `@Lookup` over `ObjectProvider`?
    a: >-
      `@Lookup` keeps Spring types out of the class: Spring subclasses the bean with CGLIB and overrides the annotated
      method to return a fresh bean on every call. It needs a non-final class, and it does not work for beans returned
      from `@Bean` methods. `ObjectProvider<T>` (or `jakarta.inject.Provider<T>`) is explicit, works everywhere and is
      easy to stub in tests, so most teams default to it.
difficulty: medium
tags: [spring, architecture]
order: 4
answer: >-
  Injection happens once, when the singleton is built, so the singleton keeps whatever object it was handed. For a
  plain prototype that is one real instance, created at that moment and then shared by every call and every thread.
  `@RequestScope` behaves differently because it is shorthand for `@Scope("request")` with
  `proxyMode = TARGET_CLASS`: the singleton receives a CGLIB proxy, and every method call on that proxy looks up the
  instance for the current request. To get a fresh prototype per use I inject `ObjectProvider<PdfRenderer>` and call
  `getObject()`, or use a `@Lookup` method. I could put a scoped proxy on the prototype too, but then every method call
  creates a new instance, which breaks any object that keeps state between calls. Request and session beans only work
  on the thread that is handling the request, and Spring never calls destroy callbacks on prototypes.
---

### Definition

| Scope | Instance lifetime | Destroy callbacks | Usual injection into a singleton |
| --- | --- | --- | --- |
| `singleton` (default) | The container | Yes, on context close | Direct |
| `prototype` | Each lookup or injection | No, the caller owns it | `ObjectProvider<T>`, `@Lookup` |
| `request` (`@RequestScope`) | One HTTP request | Yes, at request end | Scoped proxy (the annotation's default) |
| `session` (`@SessionScope`) | One HTTP session | Yes, at session end | Scoped proxy (the annotation's default) |
| `application` (`@ApplicationScope`) | One `ServletContext` | Yes | Scoped proxy |

| Technique | How it works | Watch out for |
| --- | --- | --- |
| `ObjectProvider<T>.getObject()` | Asks the container each time you call it | Nothing much; the most explicit option |
| `@Lookup` method | CGLIB overrides the method to call `getBean` | Not for `@Bean`-created beans or final classes |
| Scoped proxy (`proxyMode = TARGET_CLASS`) | A proxy resolves the real instance on every method call | With `prototype`, each call gets a new object |

### Example

```java title="PdfRenderer.java"
@Component
@Scope(ConfigurableBeanFactory.SCOPE_PROTOTYPE)
class PdfRenderer {
    private final List<String> pages = new ArrayList<>();

    void addPage(String html) {
        pages.add(html);
    }

    byte[] render() {
        return PdfEngine.render(pages);
    }
}
```

```java title="InvoiceService.java (bug)"
@Service
class InvoiceService {
    private final PdfRenderer renderer;

    InvoiceService(PdfRenderer renderer) {
        this.renderer = renderer;
    }

    byte[] invoicePdf(Invoice invoice) {
        renderer.addPage(invoice.toHtml());
        return renderer.render();
    }
}
```

```java title="InvoiceService.java (fixed)"
@Service
class InvoiceService {
    private final ObjectProvider<PdfRenderer> renderers;

    InvoiceService(ObjectProvider<PdfRenderer> renderers) {
        this.renderers = renderers;
    }

    byte[] invoicePdf(Invoice invoice) {
        PdfRenderer renderer = renderers.getObject();
        renderer.addPage(invoice.toHtml());
        return renderer.render();
    }
}
```

```java title="TenantContext.java"
@Component
@RequestScope
public class TenantContext {
    private String tenantId;

    public String tenantId() {
        return tenantId;
    }

    public void setTenantId(String tenantId) {
        this.tenantId = tenantId;
    }
}
```

A singleton that takes `TenantContext` in its constructor receives the proxy. A filter sets the tenant early in the request, and every later `tenant.tenantId()` call reaches that request's instance.

### Real-life scenario

Under load, customers started receiving invoice PDFs that contained other customers' pages, and heap usage climbed for hours. The "prototype" renderer had been injected straight into a singleton, so one renderer, and its ever-growing `pages` list, was shared by every request thread. Switching to `ObjectProvider<PdfRenderer>` gave each invoice its own renderer and fixed both the data leak and the memory growth.

### Pitfalls

- Adding `proxyMode = TARGET_CLASS` to a prototype "to fix it". `addPage` and `render` then run on two different instances.
- Using request- or session-scoped beans from `@Async` methods, `@Scheduled` jobs or message listeners. There is no request on those threads.
- Session-scoped beans are shared by concurrent requests from the same session, such as two browser tabs, so their state must be thread-safe.
- Prototypes that hold resources. Nobody calls their destroy method unless your code does.
