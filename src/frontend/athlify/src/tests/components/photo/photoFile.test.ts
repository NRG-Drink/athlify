import { describe, expect, it } from 'vitest'
import { initialsOf } from '../../../components/photo/initialsOf'
import { croppedOutputOf, drawnPhotoOf, photoProblemOf } from '../../../components/photo/photoFile'

describe('photoFile', () => {
  it.each(['image/png', 'image/webp', 'image/jpeg'])('keeps a %s file of its kind', (type) => {
    expect(croppedOutputOf(new File([], 'a', { type })).type).toBe(type)
  })

  it('names a drawn photo after what the browser encoded', () => {
    const photo = drawnPhotoOf(new Blob([], { type: 'image/png' }), 'image/webp')

    expect(photo).toMatchObject({ name: 'photo.png', type: 'image/png' })
  })
})

describe('initialsOf', () => {
  it.each([
    ['Erika Muster', 'EM'],
    ['anna maria von arx', 'AA'],
    ['Cher', 'C'],
    ['  ', ''],
  ])('gives %s the initials %s', (name, initials) => {
    expect(initialsOf(name)).toBe(initials)
  })
})

describe('photoProblemOf', () => {
  const sized = (size: number) =>
    Object.defineProperty(new File([], 'bike.jpg', { type: 'image/jpeg' }), 'size', { value: size })

  it('accepts a file of 50 MiB and no larger one', () => {
    expect(photoProblemOf(sized(50 * 1024 * 1024))).toBeNull()
    expect(photoProblemOf(sized(50 * 1024 * 1024 + 1))).toBe('photo.fileTooLarge')
  })
})
