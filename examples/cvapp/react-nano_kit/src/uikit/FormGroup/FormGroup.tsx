import type {
  HTMLAttributes,
  ReactNode
} from 'react'
import cx from 'clsx'
import typography from '../typography.module.css'
import styles from './FormGroup.module.css'

export interface FormGroupProps extends HTMLAttributes<HTMLDivElement> {
  controlId?: string
  label?: ReactNode
  description?: ReactNode
}

export function FormGroup({
  className,
  controlId,
  label,
  description,
  children,
  ...props
}: FormGroupProps) {
  const descriptionId = controlId && description
    ? `${controlId}-description`
    : undefined

  return (
    <div
      className={cx(
        styles.root,
        className
      )}
      {...props}
    >
      {label && (
        <label
          className={cx(
            styles.label,
            typography.text,
            typography.sm
          )}
          htmlFor={controlId}
        >
          {label}
        </label>
      )}
      {children}
      {description && (
        <div
          className={cx(
            styles.description,
            typography.text,
            typography.sm
          )}
          id={descriptionId}
        >
          {description}
        </div>
      )}
    </div>
  )
}
