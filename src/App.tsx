import { useState } from 'react';
import { CarouselSim } from './components/CarouselSim';
import { HomeScreen, type AppScreen } from './components/HomeScreen';
import { InverterTrainer } from './components/InverterTrainer';
import { ManualViewer } from './components/ManualViewer';
import { WiringWorkshop } from './components/WiringWorkshop';
import type { SimViewId } from './types/sim';

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('home');
  const [simView, setSimView] = useState<SimViewId>('panel');

  const navigate = (next: AppScreen, initialSimView?: SimViewId) => {
    if (initialSimView) setSimView(initialSimView);
    setScreen(next);
  };

  if (screen === 'sim') {
    return <CarouselSim initialView={simView} onBackHome={() => setScreen('home')} />;
  }

  if (screen === 'lab') {
    return <WiringWorkshop onBackHome={() => setScreen('home')} />;
  }

  if (screen === 'lab-pan') {
    return <WiringWorkshop initialPreset="pan" onBackHome={() => setScreen('home')} />;
  }

  if (screen === 'invs') {
    return <InverterTrainer backLabel="رجوع للرئيسية" onBack={() => setScreen('home')} />;
  }

  if (screen === 'm1' || screen === 'm2') {
    return <ManualViewer mode={screen} onBack={() => setScreen('home')} />;
  }

  return <HomeScreen onNavigate={navigate} />;
}
