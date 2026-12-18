const variants = {
  default: 'button-primary',
  outline: 'button-secondary',
  secondary: 'button-secondary',
  white: 'button-white',
}

export default function Button({ variant = 'default', size, fullWidth = false, className = '', type = 'button', ...props }) {
  const classes = [
    'button',
    variants[variant] ?? variants.default,
    size === 'sm' ? 'button-small' : '',
    fullWidth ? 'button-full' : '',
    className,
  ].filter(Boolean).join(' ')
  return <button type={type} className={classes} {...props} />
}
