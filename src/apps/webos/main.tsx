import { createRoot } from 'react-dom/client'
import { webos } from '../../shared/platform/webos'
import { Shell } from '../../shared/ui/Shell'

const root = document.getElementById('root')
if (root === null) throw new Error('root missing')
createRoot(root).render(<Shell platform={webos} />)
