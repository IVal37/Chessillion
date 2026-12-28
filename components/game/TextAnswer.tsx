"use client";

import { useId, useRef, useState } from "react";

/** Free recall only: no suggestions, and the browser's own autofill is turned off. */
export function TextAnswer({
  label,
  disabled,
  onSubmit,
}: {
  label: string;
  disabled: boolean;
  /** Resolves to true when the answer was wrong and can be replaced by another. */
  onSubmit: (answer: string) => Promise<boolean>;
}) {
  const id = useId();
  const [value, setValue] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const submit = async () => {
    if (!value.trim() || disabled) return;
    if (await onSubmit(value)) setValue("");
    // Null once the question is over. Otherwise the player goes straight on typing.
    input.current?.focus();
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <label htmlFor={id} className="block text-sm text-ink-soft">
        {label}
      </label>
      <input
        ref={input}
        id={id}
        name="chessillion-answer"
        className="field font-serif text-2xl sm:text-3xl"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        readOnly={disabled}
        autoFocus
        maxLength={120}
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="go"
        data-1p-ignore
        data-lpignore="true"
      />
      <button
        type="submit"
        className="btn btn-primary mt-6 min-w-36"
        disabled={disabled || !value.trim()}
      >
        Submit
      </button>
    </form>
  );
}
