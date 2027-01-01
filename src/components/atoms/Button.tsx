import type { ComponentProps } from 'react'
import styles from './Button.module.css'

interface Props extends ComponentProps<'button'> {
  variant?: 'solid' | 'quiet'
}

export const Button = ({ variant = 'quiet', className = '', ...props }: Props) => (
  <button type="button" className={`${styles.button} ${styles[variant]} ${className}`} {...props} />
)
