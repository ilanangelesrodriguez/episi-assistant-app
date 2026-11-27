"use client";
import { Button, FieldError, Input, Label, TextField } from "@heroui/react";
import { FiBookOpen, FiLoader } from "react-icons/fi";
import type { ComponentProps, ReactNode } from "react";

export function Brand() {
  return (
    <div className="brand">
      <span className="brand-icon">
        <FiBookOpen aria-hidden="true" />
      </span>
      <div>
        <strong>
          EPISI<span> Assistant</span>
        </strong>
        <small>Universidad Nacional del Santa</small>
      </div>
    </div>
  );
}
export function Action({
  className = "",
  disabled,
  children,
  ...props
}: Omit<ComponentProps<typeof Button>, "isDisabled"> & { disabled?: boolean }) {
  return (
    <Button {...props} isDisabled={disabled} className={className}>
      {children}
    </Button>
  );
}
export function Field({
  label,
  value,
  onChange,
  type = "text",
  autoComplete,
  placeholder,
  minLength,
  maxLength = 128,
  icon,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "email" | "password";
  autoComplete?: string;
  placeholder?: string;
  minLength?: number;
  maxLength?: number;
  icon?: ReactNode;
}) {
  return (
    <TextField
      isRequired
      type={type}
      value={value}
      onChange={onChange}
      className="app-field"
      minLength={minLength}
      maxLength={maxLength}
    >
      <Label>{label}</Label>
      <div className="input-wrap">
        {icon && <span className="input-icon">{icon}</span>}
        <Input
          autoComplete={autoComplete}
          placeholder={placeholder}
          className={icon ? "has-icon" : ""}
        />
      </div>
      <FieldError />
    </TextField>
  );
}
export function Loading({ children = "Cargando…" }: { children?: ReactNode }) {
  return (
    <span className="loading-state" role="status">
      <FiLoader className="spin" aria-hidden="true" />
      {children}
    </span>
  );
}
export function ErrorNotice({ message }: { message: string }) {
  return message ? (
    <div role="alert" className="alert">
      {message}
    </div>
  ) : null;
}
