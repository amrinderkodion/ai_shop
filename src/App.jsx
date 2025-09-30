import { useState } from 'react'
import viteLogo from '/vite.svg'
import './App.css'
import CrudFeature from "./features/CrudFeature";
import { resources } from "./api/resources";
import ChatWidget from './components/ChatWidget';


function App() {

  const [globalView, setGlobalView] = useState('fullpage'); 

  const isFullPage = globalView === 'fullpage';

  // NEW: Function to toggle the view, to be passed to the ChatWidget
  const toggleFullPage = () => {
    setGlobalView(isFullPage ? 'widget' : 'fullpage');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col gap-8 p-4">
      <CrudFeature
        resourceKey="users"
        endpoint={resources.users.endpoint}
        fields={resources.users.fields}
      />
      <CrudFeature
        resourceKey="products"
        endpoint={resources.products.endpoint}
        fields={resources.products.fields}
      />
      <ChatWidget 
        isFullPage={isFullPage} 
        onToggleFullPage={toggleFullPage} // <-- NEW PROP
      />
    </div>
  )
}

export default App
