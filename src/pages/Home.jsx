import Hero from "../components/Hero";
import Category from "../components/Category";
import LatestProducts from "../components/LatestProducts";
import BestSellers from "../components/BestSellers";
import PromoBanner from "../components/PromoBanner";
import Benefits from "../components/Benefits";
import Newsletter from "../components/Newsletter";
import Footer from "../components/Footer";

function Home() {
  return (
    <>
      <Hero />
      <Category/>
      <LatestProducts />
      <BestSellers />
      <PromoBanner />
      <Benefits/>
      <Newsletter/>
      <Footer/>
    </>
  );
}

export default Home;