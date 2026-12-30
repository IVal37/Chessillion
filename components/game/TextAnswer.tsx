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
  /** Told of every change the player makes, so that an unsent answer still counts when time runs out. */
  onType: (text: string) => void;
  /** Resolves to what the box should now say, or null to leave it alone. */
  onSubmit: (answer: string) => Promise<string | null>;
  /** What to say about the last attempt, on a note by the sign. */
  children?: ReactNode;
}) {
  const id = useId();
  const [value, setValue] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const submit = async () => {
    if (!value.trim() || disabled) return;
    const text = await onSubmit(value);
    if (text !== null) setValue(text);
    // Null once the question is over. Otherwise the player goes straight on typing.
    input.current?.focus();
  };
  return (
    <form
      className="answer-sign"
      // Only the box takes the focus. Losing it, even to Submit, would close a phone's keyboard.
      onMouseDown={(e) => {
        if (e.target !== input.current) e.preventDefault();
      }}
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
        // Not made read-only while a guess is judged: that too would close the keyboard.
        onChange={(e) => {
          if (disabled) return;
          setValue(e.target.value);
          onType(e.target.value);
        }}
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
