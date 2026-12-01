/**
 * Author                : DINESHKUMAR A
 * Created Date          : 01st DEC, 2026
 * Last Date Modified    : 01st DEC, 2026
 * Last Modified By      : DINESHKUMAR A
 * Description           : Form schema for the development connection settings.
 */

import { z } from 'zod'

import { httpUrlSchema } from '@/schemas/common.schema'

export const connectionSettingsSchema = z.object({
  apiBaseUrl: httpUrlSchema,
})

export type ConnectionSettingsValues = z.infer<typeof connectionSettingsSchema>
