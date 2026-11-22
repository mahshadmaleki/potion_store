
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowLeft } from "react-icons/fi";

const SERVER_URL = "http://localhost:5000";
const API_URL = `${SERVER_URL}/api`;

function imageUrl(image) {
  if (!image) return "";
  return image.startsWith("http") ? image : `${SERVER_URL}${image}`;
}

function PromoBanner() {
  const [collection, setCollection] = useState(null);

  useEffect(() => {
    const fetchCollection = async () => {
      try {
        const response = await fetch(`${API_URL}/collections`);
        const data = await response.json();

        if (!response.ok || !data.success) return;

        const activeCollections = data.collections || [];

        if (activeCollections.length > 0) {
          const selected = [...activeCollections].sort(
            (a, b) =>
              Number(a.sort_order || 0) - Number(b.sort_order || 0)
          )[0];

          setCollection(selected);
        }
      } catch (error) {
        console.error("PromoBanner error:", error);
      }
    };

    fetchCollection();
  }, []);

  if (!collection) return null;

  return (
    <section
      className="
        relative my-8 h-48 w-full overflow-hidden
        sm:my-10 sm:h-56 md:my-14 md:h-64
        lg:my-16 lg:h-96 xl:my-20 xl:h-96
      "
    >
      {collection.image && (
        <img
          src={imageUrl(collection.image)}
          alt={collection.title}
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
      )}

      <div className="absolute inset-0 bg-gradient-to-l from-black/55 via-black/25 to-black/5" />

      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center sm:gap-3 md:gap-4 lg:gap-5">
        <p className="text-[9px] tracking-[0.25em] text-white/90 sm:text-[10px] md:text-xs">
          POSHEN COLLECTION
        </p>

        <h2 className="text-xl font-semibold text-white drop-shadow-sm sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl">
          {collection.title}
        </h2>

        {collection.subtitle && (
          <p className="text-xs text-white/90 sm:text-sm md:text-base lg:text-lg">
            {collection.subtitle}
          </p>
        )}

        <Link
        to="/collections/new"
          className="
            group mt-1 flex h-9 w-32 items-center justify-center
            gap-1.5 rounded-full bg-[#C98F92] px-4 shadow-lg
            transition-all duration-300 hover:bg-[#A9686C]
            hover:shadow-xl sm:h-10 sm:w-36 md:h-11 md:w-40
            lg:h-12 lg:w-44
          "
        >
          <span className="text-[9px] font-medium text-white sm:text-xs md:text-xs lg:text-base">
            {collection.button_text || "مشاهده محصولات"}
          </span>

          <FiArrowLeft className="h-3.5 w-3.5 text-white transition-transform duration-300 group-hover:-translate-x-1 sm:h-4 sm:w-4" />
        </Link>
      </div>
    </section>
  );
}

export default PromoBanner;
