---
name: nano-kit-form
description: How to build forms with @nano_kit/form, the form layer built on @nano_kit/store signals. Covers fields and their validators, when errors are shown and dropped, structures of fields with nested groups and conditional branches, sets of fields for lists of rows and rules on a group, the form and its submit, readings (values, changes, dirty, valid, passed, invalid, errors, failures), actions (validate, reset, unmark, fill, commit, fail), errors of a server and refusals, Standard Schema validators for Zod, Valibot and ArkType, and binding fields and forms to React components with the hooks of @nano_kit/react-form. Apply when adding a form, validating input, submitting data or showing errors in a Nano Kit app. For signals, stores and DI see the nano-kit-store skill, for mutations the nano-kit-query skill.
license: MIT
compatibility:
  - Claude Code
  - Codex
  - Cursor
  - Gemini CLI
  - GitHub Copilot
  - Windsurf
  - Cline
  - Roo Code
  - Goose
  - Continue
  - OpenCode
  - Amp
  - universal
metadata:
  author: dangreen
  tags:
    - nano_kit
    - form
    - forms
    - validation
    - signals
  docs:
    paths:
      - form
      - form-integrations/react.mdx
---

# @nano_kit/form

`@nano_kit/form` models a form as a store: a field is a writable signal with validators, fields are put together into plain objects and arrays, and a form is a submit that checks them first. There are no components inside. Signals, stores and DI are described in the `nano-kit-store` skill.

## Reference

`DOCS.md` next to this file is the documentation of the released package as published on https://nano-kit.js.org, generated from the site sources. Read its relevant sections for exact signatures, rules and examples before writing code. This skill adds only conventions, choices and pitfalls.

## Structure

- Keep a form in an injectable factory next to the view that shows it, like `LoginForm$()`. Create the fields, the readings and the form there once, and return only what the view reads: the fields, the form as `form()` gives it, and the readings a view shows.
- Name the keys of fields with a leading `$`. The structure keeps it, the values drop it, so `{ $email }` reaches the handler as `{ email }`.
- A reading (`values`, `dirty`, `valid`, `invalid` and the others) creates a signal. Create it once in the factory, never in a component body or inside a `computed`.
- Give `form` and the readings the same structure. A part of it, or one field, is a structure too: `validate(steps.account)`, `dirty($name)`.
- Components read signals and call `submit`. Rules, error codes and what is sent live in the store.

## Which tool for which job

- The error under a field is `$field.$errors`. One message is its first item.
- A checklist of rules that ticks as a value is typed is `failures($field)`, with rules written as functions of one's own: the validators of the package let an empty value pass.
- A button that waits for the form to be filled in reads `valid(fields)`. Do not disable the submit button otherwise: a submit checks the fields itself and focus goes to the first one to fix.
- A tick beside a field that was left filled in right, or the mark of a finished step, is `passed`.
- Focus after a failed attempt is moved by `useForm` in React. Without an adapter it goes by `invalid(fields)`: the path equals the `name` of the input.
- A summary above the form is `errors(fields)`.
- A partial update is `form(fields, changes, handler)`. Values prepared for the server (trimmed, mapped to a DTO) go the same way, through a function of the fields.
- An edit form takes the data of a query as the reactive initial values of its fields: it follows the entity and needs no code to fill it. `commit` is for a new starting point without such data.
- A list of rows is `fieldset([...])` changed by the array functions of the store inside actions.
- A rule across fields goes on the field that shows the error, as a validator that reads the other field. A rule with an error of the whole group goes on a `fieldset`.
- Fields shown by a condition are an accessor in the structure that gives the chosen branch.
- A wizard is one structure with a part per step: `validate` a part on "Next", `form` over the whole.
- Rules shared with the server as a schema are `fieldset(fields, schema(Schema))`.
- An error only a server knows, which the handler throws, is `refused(code)` on its field.

## Validation

- Validators are pure and synchronous. A request does not belong in one: what only a server knows, like a taken email, is told at a submit. Put a refusal on the field, `refused('EMAIL_TAKEN')`, or `refused(/^PASSWORD_/, 'policy')` for a family of codes, and let the handler throw: the field takes the error, and the form does not tell it again as `$error`. A server error of another shape, or one with the problems of several fields, is read by a function, `refused(error => ...)`. Do not catch such an error in the handler to write it to the field by hand.
- A rule over data the client loads, such as a name that must not repeat a loaded list, reads the query's data in the validator. While the field is shown, what its validators read is in use, so the list loads with the field and needs no other reader in the view.
- Tell errors as codes and keep the texts in the view, in a dictionary typed by the errors of the field.
- A refusal puts its errors into the type of the field, as a validator does. Only a field whose errors are written from outside by hand, with `$errors` or `fail`, names them in its type: `field<string, 'required' | 'taken'>('', required())`.
- There is no validation mode to set. The binding of an input calls `validate($field)` as focus leaves the control, and a submit checks everything.
- An empty value passes every validator of the package except `required`: add `required()` for a field that has to be filled in.

## Submit

- A handler tells a failure by throwing, or by an error written to a field. Wrap a mutation of `@nano_kit/query` in `unwrap`: its call always resolves, and without `unwrap` the form takes a failed attempt for a passed one.
- `submit()` never rejects and does nothing while a submit is going. A view needs no `try`, no own loading flag and no guard against a second click: read `$submitting` and `$error`.
- What a handler returns is not kept. Put the answer of the server into a signal of the store when a view needs it.
- One form with arguments of `submit` serves "save" and "publish". Do not create a form per button.
- Call `reset()` of the form after a success when the form has to be empty again.
- A form lives as long as its injection context, not its view: what was typed waits for the view to come back, as a draft. A form whose values must not wait, as a password, is reset as its view goes: `onStop(mountable($error), reset)` in its factory, as a view reads `$error` for as long as it shows the form. A form kept as a draft drops what its checks found instead, `onStop(mountable($error), unmark)`: a field checked as focus left it on the way out would greet the next visit with its error.

## Views

- In React bind controls with the hooks of `@nano_kit/react-form` instead of writing `value`, `onChange` and `onBlur` by hand: one hook per kind of a control, `useFormField` for a control with another shape of props, `useForm` for the form element. `@nano_kit/preact-form` has the same hooks for Preact, where they write a field on `onInput`. `@nano_kit/svelte-form` has them as `getTextField`, `getForm` and so on: they give signals with the props, spread as `{...$emailProps}`.
- Call the hooks in the view of the form: `useForm` in the component of the form, a hook for every field beside the control it binds, and spread their props onto the controls. A part of one form's view, such as a group of its fields in a file of its own, takes the fields it renders and binds them itself, so the form's component does not hand it props and errors. Do not make a field component that any form could use, one that takes a field and calls a hook inside: the hooks are that binding already, and such a wrapper hides the props of the control under it.
- Give your own handlers and the `ref` of the form through the second argument of a hook rather than after the spread: a handler given there is called after the one of the hook, and one put after the spread replaces it. The same goes for a `ref` of the form: put after the spread, it stops focus going to the control that asks for a fix after an attempt.
- What the view does once a submit has passed, such as closing a dialog or moving focus, is `onSuccess` among the props of `useForm`, `onsuccess` of `getForm`. The handler of the form only sends: do not hand it a callback of the view through the arguments of `submit`.
- A field of a number is `field<number | undefined>(...)`: `useNumberField` takes an empty input for `undefined`. A field of a union of strings binds a `select` with `useTextField`.
- The hooks leave the wait to the view and do not mark the form element `aria-busy`: some screen readers do not announce what changes inside a busy element, the alert of an attempt too.
- Return the form as `form()` gives it from the store and hand it to `useForm` whole. Focus after a failed attempt is moved by `useForm`, to the first control with `aria-invalid`.
- Use `attempt` as the `key` of the message with `role='alert'`, so the same refusal is announced again.
- With a framework that has no adapter write the binding once per app as a function of a field that gives the props of a control: the value, a write by calling the field, `validate($field)` on a blur whose `relatedTarget` is outside the control, `aria-invalid` from `$field.$errors`.

## Pitfalls

- A field shows errors only after a check. `$errors` of a fresh field is empty: read `valid` or `failures` for what the validators say right now.
- A change of a field drops its errors and its `passed` mark until the next check. Writing the same value changes nothing.
- A function given as an initial value is read as an accessor. A field that holds a function takes an accessor that returns it.
- `dirty` compares values as they are, not by their content. Write a value that is an object as a new object.
- The values a handler gets are the same object until a field changes. Do not change it.
- Hand a set with a schema on to `form` and `validate`, not the plain object of its fields: the problems no field has taken are told only by the set.
- A schema has to answer at once. One with an asynchronous rule lets every value pass.
- `fill` writes into the rows a list already has. Create the rows first.
- `changes` gives a list whole when anything in it has changed.
