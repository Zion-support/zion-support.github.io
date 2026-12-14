import { permanentRedirect } from 'next/navigation'

export default function BuildFailureExplainerPage() {
  permanentRedirect('/apps/build-failure-review.html')
}
