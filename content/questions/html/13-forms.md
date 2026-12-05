---
id: html-forms
title: Walk me through what happens when a user submits a plain HTML form, from the fields to the request.
alsoAsked: How do forms work in HTML?
followUps:
  - q: A field shows on screen but its value never reaches the server. What would you check first?
    a: >-
      Whether it has a `name` attribute, because only named fields are submitted. Then check that it is not `disabled`
      (disabled fields are skipped, unlike `readonly` ones), that it is inside the `<form>` or linked to it with the
      `form` attribute, and, for checkboxes, that it is actually checked.
  - q: Why does a `<button>` inside a form sometimes reload the page unexpectedly?
    a: >-
      A `<button>` without a `type` defaults to `type="submit"`, so clicking it submits the form and navigates. Give
      other buttons `type="button"`. In a JavaScript-handled form, call `event.preventDefault()` in the form's
      `submit` handler rather than in a button's click handler, so pressing Enter in a field is covered too.
  - q: Why use a `<label>` instead of relying on the `placeholder`?
    a: >-
      A placeholder disappears as soon as the user types, often fails contrast, and is not a reliable accessible name.
      A `<label>` linked with `for` and `id` stays visible, is announced by screen readers, and enlarges the click
      target, because clicking the label focuses the input.
difficulty: easy
tags: [forms]
order: 13
answer: >-
  HTML forms collect user input using fields like `input`, `select`, and `textarea`. On submission, the data is sent
  to the URL in the `action` attribute using the HTTP method defined in `method`.
---

### Definition

HTML forms collect user input and submit it to a server or handle it with JavaScript.

### Basic form

```html
<form action="/submit" method="POST">
  <label for="email">Email</label>
  <input id="email" name="email" type="email">

  <button type="submit">Submit</button>
</form>
```

### Important parts

| Part | Purpose |
| --- | --- |
| `<form>` | Wraps form fields. |
| `action="/submit"` | Defines where data should be sent. |
| `method="POST"` | Defines how data is sent. |
| `name="email"` | This key is submitted with the form value. |

### Real-life scenario

Login forms, signup forms, contact forms, payment forms, and search forms all use HTML forms.

### GET vs POST

```html
<form action="/search" method="GET">
```

GET sends data in the URL. Good for search.

```html
<form action="/login" method="POST">
```

POST sends data in the request body. Good for login/signup.
