import { lazy, Suspense, useState } from 'react';
import { HomeScreen, type AppScreen } from './components/HomeScreen';
import type { SimViewId } from './types/sim';

const CarouselSim = lazy(() =>
  import('./components/CarouselSim').then((module) => ({ default: module.CarouselSim })),
);
const InverterTrainer = lazy(() =>
  import('./components/InverterTrainer').then((module) => ({ default: module.InverterTrainer })),
);
const ManualViewer = lazy(() =>
  import('./components/ManualViewer').then((module) => ({ default: module.ManualViewer })),
);
const WiringWorkshop = lazy(() =>
  import('./components/WiringWorkshop').then((module) => ({ default: module.WiringWorkshop })),
);

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('home');
  const [simView, setSimView] = useState<SimViewId>('panel');

  const navigate = (next: AppScreen, initialSimView?: SimViewId) => {
    if (initialSimView) setSimView(initialSimView);
    setScreen(next);
  };

  let content;
  if (screen === 'sim') {
    content = <CarouselSim initialView={simView} onBackHome={() => setScreen('home')} />;
  } else if (screen === 'lab') {
    content = <WiringWorkshop onBackHome={() => setScreen('home')} />;
  } else if (screen === 'lab-pan') {
    content = <WiringWorkshop initialPreset="pan" onBackHome={() => setScreen('home')} />;
  } else if (screen === 'invs') {
    content = <InverterTrainer backLabel="رجوع للرئيسية" onBack={() => setScreen('home')} />;
  } else if (screen === 'm1' || screen === 'm2') {
    content = <ManualViewer mode={screen} onBack={() => setScreen('home')} />;
  } else {
    return <HomeScreen onNavigate={navigate} />;
  }

  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#0a0f18] text-slate-300">
          جاري التحميل...
        </div>
      }
    >
      {content}
    </Suspense>
  );
}
