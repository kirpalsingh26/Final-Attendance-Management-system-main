import React from 'react'

const Button = ({ variant = 'primary', className = '', children, ...props }) => {
  const variantClass = variant === 'primary' ? 'btn btn-primary' : `btn btn-${variant}`

  return (
    <button className={`${variantClass} ${className}`} {...props}>
      {children}
    </button>
  )
}

export default Button
