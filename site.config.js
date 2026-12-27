const cluster = 'next'

const clusterText = {
  next: 'Next: a Kubernetes cluster with KEDA autoscaling.',
  live: 'It runs as a Kubernetes cluster with KEDA autoscaling.',
}

const shared = { defaultHero: 'arm', clusterText: clusterText[cluster] }

export default {
  local: { ...shared, asymptotics: 'http://localhost:5301', portfolio: '', drafts: true, heroSwitcher: true },
  production: { ...shared, asymptotics: 'https://asymptotics.tech', portfolio: 'https://jasnoormaanportfolio.vercel.app', drafts: false, heroSwitcher: false },
}
