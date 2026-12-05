---
id: testing-forms
title: A signup form shows validation errors, disables its button while saving and calls an API. Which tests would you write?
alsoAsked: How do you test forms?
followUps:
  - q: How do you check the form sent the right data to the API?
    a: >-
      Assert on the request, not on internal state. With MSW, read the body in the handler with `await request.json()`
      and assert it, or assert the `onSubmit` mock's arguments if the form takes a callback prop. Then check what the
      user sees after the response.
  - q: How do you test that the submit button can't be double-clicked?
    a: >-
      Hold the mocked response open, for example with a promise you resolve manually inside the handler, click submit
      and assert the button is disabled with `toBeDisabled()` while the request is pending. Then resolve it and assert
      only one request was made and the button is enabled again.
  - q: The form uses a custom select or combobox. How do you fill it in a test?
    a: >-
      Interact the way a user does: click the element with role `combobox`, then pick from `getByRole('option', { name:
      /india/i })`. For a native `<select>`, use `user.selectOptions`. If the component can't be reached by role, that
      is an accessibility bug to fix in the component, not a reason to fall back to test ids.
difficulty: medium
tags: [testing, forms]
order: 9
answer: >-
  I test forms by simulating real user typing and submitting. I check validation messages, disabled states, API calls,
  loading state, and success or failure output.
---

### Definition

Form testing checks user input, validation, submission, error messages, and success behavior.

### Real-life scenario

For a signup form, test required fields, invalid email, password length, and successful submit.

### Example

```tsx
function LoginForm() {
  const [email, setEmail] = React.useState<string>("");
  const [error, setError] = React.useState<string>("");

  function handleSubmit(event: React.FormEvent): void {
    event.preventDefault();

    if (!email.includes("@")) {
      setError("Invalid email");
      return;
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <label htmlFor="email">Email</label>

      <input
        id="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />

      {error && <p role="alert">{error}</p>}

      <button type="submit">Login</button>
    </form>
  );
}
```

### Test

```tsx
test("shows error for invalid email", async () => {
  render(<LoginForm />);

  await userEvent.type(screen.getByLabelText(/email/i), "wrongemail");
  await userEvent.click(screen.getByRole("button", { name: /login/i }));

  expect(screen.getByRole("alert")).toHaveTextContent("Invalid email");
});
```
