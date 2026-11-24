/**
 * ReferencesPage: the "Model & Data Sources" sidebar tab (page id `references`).
 *
 * Renders a heading and one line of text. The citation list has not been written
 * yet, so there is nothing else on the page.
 *
 * Reads no store, no JSON, and keeps no state. To add citations, put them inside
 * the outer <div> below.
 */
export function ReferencesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-uga-black">References</h2>
        <p className="text-lg text-uga-dark-gray">Citation list for this model and dashboard.</p>
      </div>
    </div>
  );
}
