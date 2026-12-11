import { PilotGuide, pilotMetadata } from '@/components/ServicePilotGuide'

const route = 'ai-fashion-design'
export const metadata = pilotMetadata(route)

export default function Page() {
  return <PilotGuide route={route} />
}
