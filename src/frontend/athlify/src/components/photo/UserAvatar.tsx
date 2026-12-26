import { Avatar, type AvatarRootProps } from '@chakra-ui/react'
import { initialsOf } from './initialsOf'
import { StoredImage } from './StoredImage'

type UserAvatarProps = Omit<AvatarRootProps, 'children'> & {
  avatarId: string | null | undefined
  name: string
  /** Empty when the name is shown beside the picture. */
  alt?: string
}

/** The profile picture of a user, or their initials without one. */
export function UserAvatar({ avatarId, name, alt = '', ...props }: UserAvatarProps) {
  const initials = <Avatar.Fallback>{initialsOf(name)}</Avatar.Fallback>
  return (
    <Avatar.Root overflow="hidden" flexShrink="0" {...props}>
      {avatarId ? (
        <StoredImage photoId={avatarId} alt={alt} objectFit="cover" fallback={initials} />
      ) : (
        initials
      )}
    </Avatar.Root>
  )
}
