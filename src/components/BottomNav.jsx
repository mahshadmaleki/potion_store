import {
  FiHome,
  FiGrid,
  FiShoppingBag,
  FiUser,
} from "react-icons/fi";

function BottomNav() {
  return (
    <nav
      className="
        fixed
        bottom-0
        left-0
        z-50
        w-full
        border-t
        border-[#E9DAD5]
        bg-white/95
        backdrop-blur-md
        lg:hidden
      "
    >
      <div
        className="
          mx-auto
          flex
          h-16
          max-w-md
          items-center
          justify-around
          px-2
          sm:h-[68px]

          md:h-20
          md:max-w-lg
        "
      >
        {/* Home */}
        <button
          type="button"
          className="
            flex
            min-w-[60px]
            flex-col
            items-center
            justify-center
            gap-1
            text-[#C98F92]
            transition-colors
            duration-300
            hover:text-[#A9686C]

            md:gap-1.5
          "
        >
          <FiHome className="h-[19px] w-[19px] md:h-6 md:w-6" />

          <span className="text-[10px] font-medium md:text-xs">
            خانه
          </span>
        </button>

        {/* Categories */}
        <button
          type="button"
          className="
            flex
            min-w-[60px]
            flex-col
            items-center
            justify-center
            gap-1
            text-[#857676]
            transition-colors
            duration-300
            hover:text-[#A9686C]

            md:gap-1.5
          "
        >
          <FiGrid className="h-[19px] w-[19px] md:h-6 md:w-6" />

          <span className="text-[10px] font-medium md:text-xs">
            دسته‌بندی
          </span>
        </button>

        {/* Cart */}
        <button
          type="button"
          className="
            relative
            flex
            min-w-[60px]
            flex-col
            items-center
            justify-center
            gap-1
            text-[#857676]
            transition-colors
            duration-300
            hover:text-[#A9686C]

            md:gap-1.5
          "
        >
          <div className="relative">
            <FiShoppingBag className="h-[19px] w-[19px] md:h-6 md:w-6" />

            <span
              className="
                absolute
                -right-2
                -top-2
                flex
                h-3.5
                w-3.5
                items-center
                justify-center
                rounded-full
                bg-[#C98F92]
                text-[7px]
                font-medium
                text-white

                md:h-4
                md:w-4
                md:text-[8px]
              "
            >
              1
            </span>
          </div>

          <span className="text-[10px] font-medium md:text-xs">
            سبد خرید
          </span>
        </button>

        {/* Account */}
        <button
          type="button"
          className="
            flex
            min-w-[60px]
            flex-col
            items-center
            justify-center
            gap-1
            text-[#857676]
            transition-colors
            duration-300
            hover:text-[#A9686C]

            md:gap-1.5
          "
        >
          <FiUser className="h-[19px] w-[19px] md:h-6 md:w-6" />

          <span className="text-[10px] font-medium md:text-xs">
            حساب کاربری
          </span>
        </button>
      </div>
    </nav>
  );
}

export default BottomNav;