"use client";

/**
 * The birth date a sign-up form asks for, so nobody under 18 gets an account
 * (lib/age). It is only checked here, never saved: the chart has its own date.
 */

import { latestAdultBirthDate, MIN_AGE, signupAgeError } from "@/lib/age";

export default function SignupBirthDate({
  value,
  onChange,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  className: string;
}) {
  const problem = value ? signupAgeError(value) : null;
  return (
    <div className="flex flex-col gap-1 mb-4">
      <label htmlFor="signup-own-birthdate" className="text-secondary text-xs">Your birth date</label>
      <input
        id="signup-own-birthdate"
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        max={latestAdultBirthDate()}
        autoComplete="bday"
        aria-describedby="signup-own-birthdate-note"
        aria-invalid={!!problem}
        className={className}
      />
      <p
        id="signup-own-birthdate-note"
        role={problem ? "alert" : undefined}
        className={`text-xs leading-relaxed ${problem ? "text-terracotta" : "text-muted"}`}
      >
        {problem ?? `Mapped is for adults ${MIN_AGE} and over. This is only to check your age.`}
      </p>
    </div>
  );
}
