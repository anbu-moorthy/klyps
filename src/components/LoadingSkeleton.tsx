export function SkeletonBox({ className = "" }: { className?: string }) {
  return (
    <div className={`bg-[#2A2A2A] rounded-lg animate-pulse ${className}`} />
  );
}

export function EditorSkeleton() {
  return (
    <div className="flex h-full overflow-hidden">
      {/* Sidebar */}
      <div className="w-60 border-r border-[#2A2A2A] p-3 flex flex-col gap-3">
        <div className="flex gap-1 mb-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <SkeletonBox key={i} className="flex-1 h-8" />
          ))}
        </div>
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonBox key={i} className={`h-10 ${i === 0 ? "w-3/4" : "w-full"}`} />
        ))}
      </div>
      {/* Preview */}
      <div className="flex-1 flex items-center justify-center bg-[#0F0F0F]">
        <SkeletonBox className="w-56 h-96 rounded-xl" />
      </div>
      {/* Timeline */}
      <div className="absolute bottom-0 left-0 right-0 h-44 border-t border-[#2A2A2A] bg-[#0F0F0F] p-3">
        <SkeletonBox className="w-full h-12 rounded-xl" />
      </div>
    </div>
  );
}
