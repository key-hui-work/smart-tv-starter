import { createRoot } from 'react-dom/client'
import { tizen } from '../../shared/platform/tizen'
import { Shell } from '../../shared/ui/Shell'

const root = document.getElementById('root')
if (root === null) throw new Error('root missing')
createRoot(root).render(<Shell platform={tizen} />)
