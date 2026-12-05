---
id: html-input-validation
title: Which HTML attributes would you use to validate a signup form, and why is that not enough on its own?
alsoAsked: What are input validation attributes?
followUps:
  - q: How do you show your own error message instead of the browser's default one?
    a: >-
      Call `setCustomValidity('message')` when the input is invalid and `setCustomValidity('')` once it is valid
      again, otherwise the field stays invalid. Read `input.validity` (`valueMissing`, `typeMismatch`,
      `patternMismatch` and so on) to pick the right message. Many teams add `novalidate` to the form and render their
      own messages while still using the Constraint Validation API.
  - q: Why does `:invalid` styling show red borders before the user has typed anything?
    a: >-
      `:invalid` matches as soon as the page loads, so empty `required` fields look broken immediately. Use
      `:user-invalid`, which only matches after the user has interacted with the field or tried to submit, or add a
      class on blur or submit yourself.
  - q: How do you make validation errors accessible?
    a: >-
      Link the error text to the field with `aria-describedby` and set `aria-invalid="true"` on the field. On submit,
      move focus to the first invalid field or to an error summary, and never mark an error with color alone.
difficulty: medium
tags: [forms, security]
order: 14
answer: >-
  Input validation attributes help validate user input directly in HTML before form submission. Examples are
  `required`, `type="email"`, `minlength`, `maxlength`, `min`, `max`, and `pattern`. HTML validation improves user
  experience, but server-side validation is still necessary for security.
---

### Definition

Input validation attributes are HTML attributes that validate form input before submission.

### Common validation attributes

- `required`
- `minlength`
- `maxlength`
- `min`
- `max`
- `pattern`
- `type`
- `step`

### Example

```html
<form>
  <label for="email">Email</label>
  <input
    id="email"
    name="email"
    type="email"
    required
  >

  <label for="password">Password</label>
  <input
    id="password"
    name="password"
    type="password"
    minlength="8"
    required
  >

  <label for="age">Age</label>
  <input
    id="age"
    name="age"
    type="number"
    min="18"
    max="60"
  >

  <button type="submit">Register</button>
</form>
```

### Pattern example

```html
<input
  type="text"
  name="username"
  pattern="[A-Za-z0-9]{4,10}"
  required
>
```

This allows only letters and numbers between 4 and 10 characters.

### Real-life scenario

A signup form should not allow empty email, weak password, or invalid age.
