import React from 'react'

const Input = ({ label, icon, className = '', id, name, ...props }) => {
  const inputId = id || name
  const hasIcon = Boolean(icon)

  return (
    <div>
      {label && (
        <label htmlFor={inputId} className="label">
          {label}
        </label>
      )}
      <div className="relative">
        {hasIcon && (
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            {icon}
          </div>
        )}
        <input
          id={inputId}
          name={name}
          className={`input ${hasIcon ? 'pl-10' : ''} ${className}`}
          {...props}
        />
      </div>
    </div>
  )
}

export default Input
