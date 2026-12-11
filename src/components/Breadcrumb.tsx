function Breadcrumb({ currentPage }: { currentPage: string }) {
  return (
    <nav className="breadcrumb" aria-label="Breadcrumb">
      <a href="#overview">Home</a>
      <span aria-hidden="true">/</span>
      <strong aria-current="page">{currentPage}</strong>
    </nav>
  )
}

export default Breadcrumb
