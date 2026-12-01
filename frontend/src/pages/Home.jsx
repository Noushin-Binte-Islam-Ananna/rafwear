import Hero from '../components/Hero.jsx'
import CategoryCards from '../components/CategoryCards.jsx'
import FeaturedProducts from '../components/FeaturedProducts.jsx'
import PromoBanner from '../components/PromoBanner.jsx'
import BrandIntro from '../components/BrandIntro.jsx'
import InfoSection from '../components/InfoSection.jsx'
import { usePageTitle } from '../utils/helpers.js'

export default function Home() {
  usePageTitle('')
  return (
    <>
      <Hero />
      <CategoryCards />
      <FeaturedProducts />
      <PromoBanner />
      <BrandIntro />
      <InfoSection />
    </>
  )
}
