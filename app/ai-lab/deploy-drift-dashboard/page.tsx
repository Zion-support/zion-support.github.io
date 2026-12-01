import { permanentRedirect } from 'next/navigation'

export default function DeployDriftDashboardPage() {
  permanentRedirect('/apps/deployment-version-compare.html')
}
