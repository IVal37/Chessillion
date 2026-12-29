"use client";

import { useId, useRef, useState, type ReactNode } from "react";

/** A wooden sign to write on. Free recall only: no suggestions, and the browser's own autofill is turned off. */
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
  /** What to say about the last attempt, on a note by the sign. */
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
      className="answer-sign"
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
        // Blank, but it lets the styles tell an empty box from one in use.
        placeholder=" "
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
      <div className="answer-row">
        <button
          type="submit"
          className="btn btn-gold shrink-0"
          disabled={disabled || !value.trim()}
        >
          Submit
        </button>
        {children}
      </div>
    </form>
  );
}
