/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 02nd DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Runtime schema for the local restaurant scene layout.
 */

import { z } from 'zod'

// =========================================================
// SCENE CONFIGURATION
// =========================================================

const vector3Schema = z.tuple([z.number(), z.number(), z.number()])

const tableSchema = z.object({
  id: z.string().uuid(),
  tableNumber: z.string().regex(/^T\d{2}$/),
  capacity: z.number().int().positive(),
  shape: z.enum(['round', 'square', 'rectangle']),
  position: vector3Schema,
  rotation: z.number(),
})

const boxColliderSchema = z.object({
  id: z.string().min(1),
  type: z.literal('box'),
  position: vector3Schema,
  size: vector3Schema,
  collisionSize: vector3Schema.optional(),
})

const windowSchema = z.object({
  id: z.string().min(1),
  wall: z.enum(['left', 'right']),
  position: vector3Schema,
  size: z.tuple([z.number().positive(), z.number().positive()]),
})

const plantSchema = z.object({
  id: z.string().min(1),
  position: vector3Schema,
  scale: z.number().positive(),
})

const pendantSchema = z.object({
  id: z.string().min(1),
  position: vector3Schema,
})

export const restaurantLayoutSchema = z
  .object({
    scene: z.object({
      name: z.string().min(1),
      floors: z.literal(1),
      dimensions: z.object({
        width: z.number().positive(),
        depth: z.number().positive(),
        wallHeight: z.number().positive(),
      }),
      camera: z.object({
        startPosition: vector3Schema,
        startRotation: vector3Schema,
        eyeHeight: z.number().positive(),
      }),
    }),
    tables: z.array(tableSchema).min(15).max(20),
    colliders: z.array(boxColliderSchema),
    windows: z.array(windowSchema),
    plants: z.array(plantSchema),
    pendants: z.array(pendantSchema),
  })
  .superRefine((layout, context) => {
    const identifiers = new Set<string>()
    const tableNumbers = new Set<string>()

    layout.tables.forEach((table, index) => {
      if (identifiers.has(table.id)) {
        context.addIssue({
          code: 'custom',
          path: ['tables', index, 'id'],
          message: 'Table IDs must be unique.',
        })
      }

      if (tableNumbers.has(table.tableNumber)) {
        context.addIssue({
          code: 'custom',
          path: ['tables', index, 'tableNumber'],
          message: 'Table numbers must be unique.',
        })
      }

      identifiers.add(table.id)
      tableNumbers.add(table.tableNumber)
    })
  })

export type RestaurantLayout = z.infer<typeof restaurantLayoutSchema>
export type RestaurantTable = RestaurantLayout['tables'][number]
export type RestaurantPosition = [number, number, number]
