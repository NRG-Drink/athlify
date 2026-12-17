import { screen } from '@testing-library/react'

export const primaryNav = () => screen.getByRole('navigation', { name: 'Hauptnavigation' })
