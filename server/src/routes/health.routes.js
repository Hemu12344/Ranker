import { Router } from 'express'

const router = Router()

router.get('/', (req, res) => {
res.status(200).json({
success: true,
message: 'Grovaya backend is running successfully!',
service: 'Grovaya API',
timestamp: new Date().toISOString(),
})
})

export default router