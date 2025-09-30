import './App.css'
import CrudFeature from "./features/CrudFeature";
import { resources } from "./api/resources";

function App() {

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
    </div>
  )
}

export default App
