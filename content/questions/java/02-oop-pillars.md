---
id: java-oop-pillars
title: Explain the four OOP pillars using a payment module you'd actually build, not the textbook `Animal` example.
followUps:
  - q: What is the difference between method overloading and method overriding?
    a: >-
      Overloading is several methods with the same name but different parameter lists, chosen by the compiler from the
      argument types (compile-time polymorphism). Overriding is a subclass replacing an inherited method with the same
      signature, chosen at run time from the object's actual class (runtime polymorphism). An override may narrow the
      return type, but it cannot reduce visibility or throw broader checked exceptions.
  - q: Why do people say "favour composition over inheritance"?
    a: >-
      Inheritance couples a subclass to its parent's internals, so a change in the parent can break every child, and
      Java allows only one superclass. Composition holds a collaborator behind an interface, so behaviour can be swapped
      or combined and tested with a fake. Use inheritance only for a true, stable is-a relationship.
  - q: Can you override a static or a private method?
    a: >-
      No. A private method is not visible to the subclass, so a method with the same name there is simply a new method.
      A static method with the same signature in a subclass hides the parent's one: which one runs depends on the
      reference type at compile time, not on the object, so there is no runtime polymorphism.
difficulty: easy
tags: [oop]
order: 2
answer: >-
  Encapsulation keeps state private and exposes behaviour that protects invariants, like a `Wallet` whose balance can
  only change through `credit` and `debit`. Abstraction exposes what a component does and hides how, like a
  `PaymentMethod` interface the checkout calls without knowing whether UPI or a card is behind it. Inheritance lets a
  class reuse and specialise another through an is-a relationship, such as a corporate card that waives the card fee.
  Polymorphism lets the same `pay()` call run different code depending on the runtime object, so adding a new payment
  method does not change the checkout code.
---

### Definition

| Pillar | Idea | In a payment module |
| --- | --- | --- |
| Encapsulation | Hide state, expose behaviour that keeps it valid | `Wallet` has a private balance; `debit()` rejects overdrafts |
| Abstraction | Depend on *what*, not *how* | Checkout calls `PaymentMethod.pay()` and never sees UPI or card APIs |
| Inheritance | Reuse and specialise through is-a | `CorporateCardPayment extends CardPayment` and only changes the fee |
| Polymorphism | One call, many implementations, chosen at run time | `method.pay(total)` runs UPI or card logic depending on the object |

Polymorphism comes in two forms: **compile-time** (method overloading, resolved by argument types) and **runtime** (method overriding, resolved by dynamic dispatch on the actual object).

### Example

```java title="Payments.java"
import java.math.BigDecimal;

interface PaymentMethod {
    String pay(BigDecimal amount);
}

class Wallet {
    private BigDecimal balance = BigDecimal.ZERO;

    public void credit(BigDecimal amount) {
        if (amount.signum() <= 0) throw new IllegalArgumentException("Amount must be positive");
        balance = balance.add(amount);
    }

    public void debit(BigDecimal amount) {
        if (amount.compareTo(balance) > 0) throw new IllegalStateException("Insufficient balance");
        balance = balance.subtract(amount);
    }

    public BigDecimal balance() {
        return balance;
    }
}

class UpiPayment implements PaymentMethod {
    private final String vpa;

    UpiPayment(String vpa) {
        this.vpa = vpa;
    }

    @Override
    public String pay(BigDecimal amount) {
        return "Collect request for " + amount + " sent to " + vpa;
    }
}

class CardPayment implements PaymentMethod {
    protected BigDecimal fee(BigDecimal amount) {
        return amount.multiply(new BigDecimal("0.02"));
    }

    @Override
    public String pay(BigDecimal amount) {
        return "Charged " + amount.add(fee(amount)) + " to card";
    }
}

class CorporateCardPayment extends CardPayment {
    @Override
    protected BigDecimal fee(BigDecimal amount) {
        return BigDecimal.ZERO;
    }
}

class Checkout {
    String complete(PaymentMethod method, BigDecimal total) {
        return method.pay(total);
    }
}
```

`Checkout` only knows the interface. Passing a `CorporateCardPayment` runs the inherited `pay()` with the overridden `fee()`, which is runtime polymorphism.

### Real-life scenario

Product asks for "Pay with wallet". You add `WalletPayment implements PaymentMethod` and register it. `Checkout`, its tests and the order flow do not change, which is the open/closed principle falling out of abstraction plus polymorphism.

### Pitfalls

- Generating a public getter and setter for every field is not encapsulation. A public `setBalance()` lets any caller break the invariant.
- Building deep inheritance trees just to reuse code. Prefer composition and small interfaces.
- Confusing abstraction with the `abstract` keyword. An interface is usually the better abstraction boundary.
