import { submitIntake } from '@/lib/submit-intake'

export const POST = (request: Request) => submitIntake(request, true)
