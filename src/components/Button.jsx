import React from "react";
export default function Button({
  children,
  variant = "secondary",
  className = "",
  type = "button",
  ...props
}) {
  return (
    <button
      type={type}
      className={`btn ${variant === "primary" ? "primary" : ""} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
}
