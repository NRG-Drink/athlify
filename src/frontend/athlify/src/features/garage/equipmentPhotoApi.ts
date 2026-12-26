import { removePhoto, uploadPhoto } from '../../components/photo/photoRequests'

const photoPaths = { bike: 'bikes', gadget: 'gadgets' } as const

export type PhotoOwnerKind = keyof typeof photoPaths

const photoUrl = (kind: PhotoOwnerKind, uid: string) =>
  `/api/${photoPaths[kind]}/${encodeURIComponent(uid)}/photo`

export const putEquipmentPhoto = (kind: PhotoOwnerKind, uid: string, file: File) =>
  uploadPhoto(photoUrl(kind, uid), file)

export const deleteEquipmentPhoto = (kind: PhotoOwnerKind, uid: string) =>
  removePhoto(photoUrl(kind, uid))
