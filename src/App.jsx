import { useState } from 'react'
import Landing from './components/Landing'
import Onboarding from './components/Onboarding'
import DeviceLinking from './components/DeviceLinking'
import Dashboard from './components/Dashboard'

function App() {
  const [currentView, setCurrentView] = useState('landing')
  const [dogProfile, setDogProfile] = useState(null)

  function handleTryDemo() {
    setCurrentView('onboarding')
  }

  function handleOnboardingContinue(profileData) {
    setDogProfile(profileData)
    setCurrentView('device-linking')
  }

  function handleLinkComplete() {
    setCurrentView('dashboard')
  }

  function handleBackToOnboarding() {
    setCurrentView('onboarding')
  }

  if (currentView === 'landing') {
    return <Landing onTryDemo={handleTryDemo} />
  }

  if (currentView === 'onboarding') {
    return <Onboarding onContinue={handleOnboardingContinue} />
  }

  if (currentView === 'device-linking') {
    return (
      <DeviceLinking
        onLinkComplete={handleLinkComplete}
        onBack={handleBackToOnboarding}
      />
    )
  }

  return <Dashboard dogProfile={dogProfile} />
}

export default App
