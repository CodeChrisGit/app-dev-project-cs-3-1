import PropertyForm from '@/components/PropertyForm';

export default function NewProperty() {
  return (
    <div className="admin-page">
      <div className="page-head">
        <h1>Add property</h1>
      </div>
      <div className="panel">
        <PropertyForm />
      </div>
    </div>
  );
}
