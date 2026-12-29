"use client";

import { useId, useRef, useState, type ReactNode } from "react";

/** Free recall only: no suggestions, and the browser's own autofill is turned off. */
export function TextAnswer({
  label,
  disabled,
  onType,
  onSubmit,
  children,
}: {
  label: string;
  disabled: boolean;
  /** Told of every change, so that an unsent answer still counts when time runs out. */
  onType: (text: string) => void;
  /** Resolves to true when the answer was wrong and can be replaced by another. */
  onSubmit: (answer: string) => Promise<boolean>;
  /** What to say about the last attempt, beside the button. */
  children?: ReactNode;
}) {
  const id = useId();
  const [value, setValue] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const change = (text: string) => {
    setValue(text);
    onType(text);
  };
  const submit = async () => {
    if (!value.trim() || disabled) return;
    if (await onSubmit(value)) change("");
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
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        ref={input}
        id={id}
        name="chessillion-answer"
        className="answer-box"
        value={value}
        onChange={(e) => change(e.target.value)}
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
      <div className="mt-5 flex items-center gap-5 font-display text-2xl leading-tight roomy:mt-7 roomy:gap-7 roomy:text-3xl">
        <button
          type="submit"
          className="btn btn-gold btn-large shrink-0"
          disabled={disabled || !value.trim()}
        >
          Submit
        </button>
        {children}
      </div>
    </form>
  );
}
