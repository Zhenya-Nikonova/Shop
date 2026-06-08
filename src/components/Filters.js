import React from 'react';

class Filters extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      attributeCategories: [],
      brandCategories: [],
      selectedAttribute: 'all',
      selectedBrand: 'all',
      minPrice: '',
      maxPrice: '',
      sortBy: 'default',
      searchQuery: ''
    };
  }

  componentDidMount() {
    this.loadCategories();
  }

  loadCategories() {
    fetch('/api/items?attribute_category=all&brand_category=all')
      .then((res) => res.json())
      .then((items) => {
        if (Array.isArray(items)) {
          const attributes = [...new Set(items.map((i) => i.attribute_category).filter(Boolean))];
          const brands = [...new Set(items.map((i) => i.brand_category).filter(Boolean))];
          this.setState({
            attributeCategories: attributes,
            brandCategories: brands
          });
        }
      })
      .catch((err) => console.error('Failed to load categories:', err));
  }

  handleFilterChange() {
    const { selectedAttribute, selectedBrand, minPrice, maxPrice, sortBy, searchQuery } = this.state;
    
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.append('search', searchQuery.trim());
    if (selectedAttribute !== 'all') params.append('attribute_category', selectedAttribute);
    if (selectedBrand !== 'all') params.append('brand_category', selectedBrand);
    if (minPrice) params.append('min_price', minPrice);
    if (maxPrice) params.append('max_price', maxPrice);
    if (sortBy !== 'default') params.append('sort', sortBy);

    this.props.onFilterChange(params.toString());
  }

  handleAttributeChange(value) {
    this.setState({ selectedAttribute: value }, () => this.handleFilterChange());
  }

  handleBrandChange(value) {
    this.setState({ selectedBrand: value }, () => this.handleFilterChange());
  }

  handleSearchChange(value) {
    this.setState({ searchQuery: value }, () => this.handleFilterChange());
  }

  handleMinPriceChange(value) {
    this.setState({ minPrice: value }, () => this.handleFilterChange());
  }

  handleMaxPriceChange(value) {
    this.setState({ maxPrice: value }, () => this.handleFilterChange());
  }

  handleSortChange(value) {
    this.setState({ sortBy: value }, () => this.handleFilterChange());
  }

  resetFilters() {
    this.setState({
      selectedAttribute: 'all',
      selectedBrand: 'all',
      minPrice: '',
      maxPrice: '',
      sortBy: 'default'
    }, () => this.handleFilterChange());
  }

  render() {
    const { attributeCategories, brandCategories, selectedAttribute, selectedBrand, minPrice, maxPrice, sortBy } = this.state;

    return (
      <div className="filters-sidebar">
        <div className="filters-header">
          <h3>Фильтры</h3>
          <button className="reset-filters-btn" onClick={() => this.resetFilters()}>
            Сбросить все
          </button>
        </div>

        <div className="filter-group-vertical">
          
        </div>

        {/* Категория (тип) */}
        <div className="filter-group-vertical">
          <label className="filter-label">Категория (тип)</label>
          <select 
            className="filter-select"
            value={selectedAttribute} 
            onChange={(e) => this.handleAttributeChange(e.target.value)}
          >
            <option value="all">Все</option>
            {attributeCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Бренд (игра) */}
        <div className="filter-group-vertical">
          <label className="filter-label">Бренд (игра)</label>
          <select 
            className="filter-select"
            value={selectedBrand} 
            onChange={(e) => this.handleBrandChange(e.target.value)}
          >
            <option value="all">Все</option>
            {brandCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Цена */}
        <div className="filter-group-vertical">
          <label className="filter-label">Цена</label>
          <div className="price-inputs-vertical">
            <input
              type="number"
              className="price-input"
              value={minPrice}
              onChange={(e) => this.handleMinPriceChange(e.target.value)}
              placeholder="От"
              min="0"
            />
            <span className="price-separator">—</span>
            <input
              type="number"
              className="price-input"
              value={maxPrice}
              onChange={(e) => this.handleMaxPriceChange(e.target.value)}
              placeholder="До"
              min="0"
            />
          </div>
        </div>

        {/* Сортировка */}
        <div className="filter-group-vertical">
          <label className="filter-label">Сортировка</label>
          <select 
            className="filter-select"
            value={sortBy} 
            onChange={(e) => this.handleSortChange(e.target.value)}
          >
            <option value="default">По умолчанию</option>
            <option value="price_asc">Цена: по возрастанию</option>
            <option value="price_desc">Цена: по убыванию</option>
            <option value="name_asc">Название: А-Я</option>
            <option value="name_desc">Название: Я-А</option>
          </select>
        </div>
      </div>
    );
  }
}

export default Filters;