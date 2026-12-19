import { Box, Button, Text, type ButtonProps } from '@chakra-ui/react'
import type { Ref } from 'react'

interface ViewBarChipButtonProps extends ButtonProps {
  label: string
  value: string
  isSet: boolean
  /** Shows a dot that marks unsaved changes. */
  changed?: boolean
  /** Stacks label and value for the narrow dock. */
  docked: boolean
  ref?: Ref<HTMLButtonElement>
}

/** A chip that names a setting and its value; the popover around it opens from this button. */
export function ViewBarChipButton({
  label,
  value,
  isSet,
  changed = false,
  docked,
  ...rest
}: ViewBarChipButtonProps) {
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      bg={isSet ? 'colorPalette.subtle' : 'bg.panel'}
      borderColor={isSet ? 'colorPalette.emphasized' : 'border.emphasized'}
      rounded={docked ? 'l2' : 'full'}
      minW="0"
      flexShrink="1"
      {...(docked && {
        h: '11',
        w: 'full',
        minW: '0',
        px: '1',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: '0',
        lineHeight: '1.2',
      })}
      {...rest}
    >
      <Text
        as="span"
        color="fg.muted"
        fontWeight="normal"
        fontSize={docked ? 'xs' : 'sm'}
        flexShrink="0"
      >
        {label}
      </Text>{' '}
      <Text
        as="span"
        fontSize={docked ? 'xs' : 'sm'}
        fontWeight="semibold"
        truncate
        maxW={docked ? 'full' : '14rem'}
      >
        {value}
      </Text>
      {changed && (
        <Box
          as="span"
          aria-hidden
          boxSize="2"
          rounded="full"
          bg="colorPalette.solid"
          flexShrink="0"
          {...(docked && { position: 'absolute', top: '1.5', insetEnd: '1.5' })}
        />
      )}
    </Button>
  )
}
