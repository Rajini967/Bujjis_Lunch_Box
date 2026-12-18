export default function DietaryBadge({ type, showLabel = false }) {
  const isVeg = type === 'veg'
  const isMixed = type === 'mixed' || type === 'both'

  if (isMixed) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-100 px-2.5 py-0.5 text-xs font-semibold text-gold-900 border border-gold-300">
        Veg &amp; Non-Veg
      </span>
    )
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
      <span
        className={`inline-flex h-4 w-4 items-center justify-center rounded-sm border-2 ${
          isVeg ? 'border-emerald-700' : 'border-red-700'
        } bg-white`}
        title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
      >
        {isVeg ? (
          <span className="h-2 w-2 rounded-full bg-emerald-700" />
        ) : (
          <span className="h-0 w-0 border-l-[4px] border-r-[4px] border-b-[7px] border-l-transparent border-r-transparent border-b-red-700" />
        )}
      </span>
      {showLabel && (
        <span className={isVeg ? 'text-emerald-800' : 'text-red-800'}>
          {isVeg ? 'Veg' : 'Non-Veg'}
        </span>
      )}
    </span>
  )
}
