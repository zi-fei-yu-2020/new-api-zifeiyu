'use client'

import {
  AlertTriangle,
  CheckCircle2,
  Info,
  LoaderCircle,
  XCircle,
} from 'lucide-react'
import { Toaster as Sonner, type ToasterProps } from 'sonner'

import { useThemeCustomization } from '@/context/theme-customization-provider'

const Toaster = (props: ToasterProps) => {
  const { mode } = useThemeCustomization()
  return (
    <Sonner
      theme={mode}
      className='toaster group font-sans'
      icons={{
        success: (
          <CheckCircle2 className='text-success size-4' strokeWidth={1.5} />
        ),
        info: <Info className='text-info size-4' strokeWidth={1.5} />,
        warning: (
          <AlertTriangle className='text-warning size-4' strokeWidth={1.5} />
        ),
        error: (
          <XCircle className='text-destructive size-4' strokeWidth={1.5} />
        ),
        loading: (
          <LoaderCircle
            className='text-muted-foreground size-4 animate-spin'
            strokeWidth={1.5}
          />
        ),
      }}
      toastOptions={{
        classNames: {
          toast: 'shadow-sm! font-medium!',
          title: 'font-semibold! tracking-tight!',
          description: 'text-muted-foreground!',
          actionButton:
            'rounded-md! border-transparent! bg-primary! text-primary-foreground! hover:bg-primary/90!',
          cancelButton:
            'rounded-md! border! border-border! bg-popover! text-popover-foreground! hover:bg-muted! hover:text-foreground!',
          closeButton:
            'rounded-md! border! border-border! bg-popover! text-popover-foreground! hover:bg-muted! hover:text-foreground!',
        },
      }}
      style={
        {
          '--normal-bg': 'var(--popover)',
          '--normal-text': 'var(--popover-foreground)',
          '--normal-border': 'var(--border)',
          '--success-bg':
            'color-mix(in oklch, var(--success) 8%, var(--popover))',
          '--success-border': 'var(--border)',
          '--success-text': 'var(--popover-foreground)',
          '--info-bg': 'color-mix(in oklch, var(--info) 8%, var(--popover))',
          '--info-border': 'var(--border)',
          '--info-text': 'var(--popover-foreground)',
          '--warning-bg':
            'color-mix(in oklch, var(--warning) 8%, var(--popover))',
          '--warning-border': 'var(--border)',
          '--warning-text': 'var(--popover-foreground)',
          '--error-bg':
            'color-mix(in oklch, var(--destructive) 8%, var(--popover))',
          '--error-border': 'var(--border)',
          '--error-text': 'var(--popover-foreground)',
          '--border-radius': 'var(--radius)',
        } as React.CSSProperties
      }
      {...props}
    />
  )
}

export { Toaster }
