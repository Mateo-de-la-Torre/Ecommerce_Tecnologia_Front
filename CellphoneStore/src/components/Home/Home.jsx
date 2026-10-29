import React from "react";
import Carousels from "../Carousel/Carousel";
import ProductCarousel from "../ProductCarousel/ProductCarousel";
import CatalogStatus from "../CatalogStatus/CatalogStatus";

const Home = ({ productList, status = "ready", onRetry }) => {
  return (
    <>
      <Carousels />
      <h2
        style={{
          textAlign: "center",
          margin: "40px 0 20px",
        }}
      >
        Productos Destacados
      </h2>
      <CatalogStatus
        status={status}
        onRetry={onRetry}
        isEmpty={productList.length === 0}
      >
        <ProductCarousel products={productList} />
      </CatalogStatus>
    </>
  );
};

export default Home;
