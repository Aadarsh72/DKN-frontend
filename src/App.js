// App.js - Complete with working borrow functionality
import React, { useState, useEffect } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';

const API_BASE = 'http://localhost:5000/api';

const App = () => {
  const [currentUser, setCurrentUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [books, setBooks] = useState([]);
  const [allBooks, setAllBooks] = useState([]);
  const [borrows, setBorrows] = useState([]);
  const [userBorrows, setUserBorrows] = useState([]);
  const [dashboardStats, setDashboardStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Form states
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [registerForm, setRegisterForm] = useState({ 
    username: '', 
    email: '', 
    password: '', 
    confirmPassword: '',
    role: 'user' 
  });
  const [bookForm, setBookForm] = useState({ 
    title: '', 
    author: '', 
    year: '', 
    genre: '' 
  });
  const [editingBook, setEditingBook] = useState(null);
  const [showAllBooks, setShowAllBooks] = useState(false);

  // Fetch data based on user role
  useEffect(() => {
    if (currentUser) {
      fetchBooks();
      fetchUserBorrows();
      
      if (currentUser.role === 'admin' || currentUser.role === 'librarian') {
        fetchAllBooks();
        fetchAllUsers();
        fetchAllBorrows();
        fetchDashboardStats();
      }
    }
  }, [currentUser, showAllBooks]);

  // API call helper
  const apiCall = async (url, options = {}) => {
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    };
    
    // Add user info for role-based endpoints
    if (currentUser) {
      headers['X-User-Id'] = currentUser.id;
      headers['X-User-Role'] = currentUser.role;
    }
    
    try {
      const response = await fetch(url, { ...options, headers });
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || `HTTP ${response.status}`);
      }
      
      return data;
    } catch (err) {
      throw err;
    }
  };

  // Auth functions
  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const data = await apiCall(`${API_BASE}/login`, {
        method: 'POST',
        body: JSON.stringify(loginForm)
      });

      setCurrentUser(data.user);
      setSuccess(`Welcome back, ${data.user.username}! (Role: ${data.user.role})`);
      setLoginForm({ username: '', password: '' });
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Validation
    if (registerForm.password !== registerForm.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (registerForm.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    try {
      const data = await apiCall(`${API_BASE}/register`, {
        method: 'POST',
        body: JSON.stringify({
          username: registerForm.username,
          email: registerForm.email,
          password: registerForm.password,
          role: registerForm.role
        })
      });

      setSuccess('Registration successful! Please login.');
      setRegisterForm({ 
        username: '', 
        email: '', 
        password: '', 
        confirmPassword: '',
        role: 'user' 
      });
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setBooks([]);
    setAllBooks([]);
    setUsers([]);
    setBorrows([]);
    setUserBorrows([]);
    setSuccess('Logged out successfully');
  };

  // Data fetching functions
  const fetchBooks = async () => {
    try {
      const data = await apiCall(
        `${API_BASE}/books?userId=${currentUser.id}&role=${currentUser.role}&showAll=${showAllBooks}`
      );
      setBooks(data);
    } catch (err) {
      console.error('Failed to fetch books:', err);
    }
  };

  const fetchAllBooks = async () => {
    try {
      const data = await apiCall(`${API_BASE}/books/all`);
      setAllBooks(data);
    } catch (err) {
      console.error('Failed to fetch all books:', err);
    }
  };

  const fetchAllUsers = async () => {
    try {
      const data = await apiCall(`${API_BASE}/users`);
      setUsers(data);
    } catch (err) {
      console.error('Failed to fetch users:', err);
    }
  };

  const fetchAllBorrows = async () => {
    try {
      const data = await apiCall(`${API_BASE}/borrows`);
      setBorrows(data);
    } catch (err) {
      console.error('Failed to fetch borrows:', err);
    }
  };

  const fetchUserBorrows = async () => {
    try {
      const data = await apiCall(`${API_BASE}/users/${currentUser.id}/borrows`);
      setUserBorrows(data);
    } catch (err) {
      console.error('Failed to fetch user borrows:', err);
    }
  };

  const fetchDashboardStats = async () => {
    try {
      const data = await apiCall(`${API_BASE}/dashboard/stats`);
      setDashboardStats(data);
    } catch (err) {
      console.error('Failed to fetch dashboard stats:', err);
    }
  };

  // Book functions
  const handleBookSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Validation
    if (!bookForm.title.trim() || !bookForm.author.trim()) {
      setError('Title and author are required');
      return;
    }

    setLoading(true);

    try {
      const url = editingBook ? `${API_BASE}/books/${editingBook.id}` : `${API_BASE}/books`;
      const method = editingBook ? 'PUT' : 'POST';
      
      const bookData = {
        ...bookForm,
        userId: currentUser.id
      };

      const data = await apiCall(url, {
        method,
        body: JSON.stringify(bookData)
      });

      setSuccess(editingBook ? 'Book updated successfully!' : 'Book added successfully!');
      setBookForm({ title: '', author: '', year: '', genre: '' });
      setEditingBook(null);
      
      // Refresh data
      fetchBooks();
      if (currentUser.role === 'admin' || currentUser.role === 'librarian') {
        fetchAllBooks();
        fetchDashboardStats();
      }
    } catch (err) {
      setError(err.message || 'Operation failed');
    } finally {
      setLoading(false);
    }
  };

  const handleEditBook = (book) => {
    setEditingBook(book);
    setBookForm({
      title: book.title,
      author: book.author,
      year: book.year || '',
      genre: book.genre || ''
    });
    window.scrollTo(0, 0);
  };

  const handleDeleteBook = async (id) => {
    if (!window.confirm('Are you sure you want to delete this book?')) return;

    setLoading(true);

    try {
      await apiCall(`${API_BASE}/books/${id}`, {
        method: 'DELETE'
      });

      setSuccess('Book deleted successfully!');
      
      // Refresh data
      fetchBooks();
      if (currentUser.role === 'admin' || currentUser.role === 'librarian') {
        fetchAllBooks();
        fetchDashboardStats();
      }
    } catch (err) {
      setError(err.message || 'Delete failed');
    } finally {
      setLoading(false);
    }
  };

  // FIXED: Borrow book function
  const handleBorrowBook = async (bookId, bookTitle) => {
    if (!window.confirm(`Are you sure you want to borrow "${bookTitle}"?`)) return;

    setLoading(true);

    try {
      const data = await apiCall(`${API_BASE}/books/${bookId}/borrow`, {
        method: 'POST',
        body: JSON.stringify({ userId: currentUser.id })
      });

      // Get due date from response or calculate it
      const dueDate = data.borrow?.dueDate 
        ? new Date(data.borrow.dueDate).toLocaleDateString()
        : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toLocaleDateString();
      
      setSuccess(`"${bookTitle}" borrowed successfully! Due date: ${dueDate}`);
      
      // Refresh data immediately
      await fetchBooks();
      await fetchUserBorrows();
      if (currentUser.role === 'admin' || currentUser.role === 'librarian') {
        await fetchAllBooks();
        await fetchAllBorrows();
        await fetchDashboardStats();
      }
    } catch (err) {
      setError(err.message || 'Failed to borrow book. It may already be borrowed or unavailable.');
    } finally {
      setLoading(false);
    }
  };

  const handleReturnBook = async (bookId, bookTitle) => {
    if (!window.confirm(`Are you sure you want to return "${bookTitle}"?`)) return;

    setLoading(true);

    try {
      await apiCall(`${API_BASE}/books/${bookId}/return`, {
        method: 'POST'
      });

      setSuccess(`"${bookTitle}" returned successfully!`);
      
      // Refresh data
      fetchBooks();
      fetchUserBorrows();
      if (currentUser.role === 'admin' || currentUser.role === 'librarian') {
        fetchAllBooks();
        fetchAllBorrows();
        fetchDashboardStats();
      }
    } catch (err) {
      setError(err.message || 'Return failed');
    } finally {
      setLoading(false);
    }
  };

  // User management functions (admin only)
  const handleUpdateUserRole = async (userId, newRole, username) => {
    if (!window.confirm(`Change ${username}'s role to ${newRole}?`)) return;

    setLoading(true);

    try {
      await apiCall(`${API_BASE}/users/${userId}/role`, {
        method: 'PUT',
        body: JSON.stringify({ role: newRole })
      });

      setSuccess(`${username}'s role updated to ${newRole}`);
      fetchAllUsers();
    } catch (err) {
      setError(err.message || 'Failed to update user role');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelEdit = () => {
    setEditingBook(null);
    setBookForm({ title: '', author: '', year: '', genre: '' });
  };

  // Render login/register forms if not authenticated
  if (!currentUser) {
    return (
      <div className="container mt-5">
        <div className="row justify-content-center">
          <div className="col-md-10">
            <div className="card shadow">
              <div className="card-header bg-primary text-white">
                <h3 className="text-center">Library Management System</h3>
                <p className="text-center mb-0">Role-Based Access Control</p>
              </div>
              
              <div className="card-body">
                {error && <div className="alert alert-danger">{error}</div>}
                {success && <div className="alert alert-success">{success}</div>}
                
                <div className="row">
                  {/* Login Form */}
                  <div className="col-md-6 border-end">
                    <h4 className="mb-4">Login</h4>
                    <form onSubmit={handleLogin}>
                      <div className="mb-3">
                        <label className="form-label">Username or Email</label>
                        <input
                          type="text"
                          className="form-control"
                          value={loginForm.username}
                          onChange={(e) => setLoginForm({...loginForm, username: e.target.value})}
                          required
                        />
                      </div>
                      <div className="mb-3">
                        <label className="form-label">Password</label>
                        <input
                          type="password"
                          className="form-control"
                          value={loginForm.password}
                          onChange={(e) => setLoginForm({...loginForm, password: e.target.value})}
                          required
                        />
                      </div>
                      <button 
                        type="submit" 
                        className="btn btn-primary w-100"
                        disabled={loading}
                      >
                        {loading ? 'Logging in...' : 'Login'}
                      </button>
                    </form>
                    <div className="mt-3">
                      <h6>Demo Users:</h6>
                      <ul className="list-unstyled">
                        <li><strong>Admin:</strong> admin / admin123</li>
                        <li><strong>Librarian:</strong> librarian / librarian123</li>
                        <li><strong>User:</strong> user / user123</li>
                      </ul>
                    </div>
                  </div>
                  
                  {/* Register Form */}
                  <div className="col-md-6">
                    <h4 className="mb-4">Register</h4>
                    <form onSubmit={handleRegister}>
                      <div className="mb-3">
                        <label className="form-label">Username</label>
                        <input
                          type="text"
                          className="form-control"
                          value={registerForm.username}
                          onChange={(e) => setRegisterForm({...registerForm, username: e.target.value})}
                          required
                        />
                      </div>
                      <div className="mb-3">
                        <label className="form-label">Email</label>
                        <input
                          type="email"
                          className="form-control"
                          value={registerForm.email}
                          onChange={(e) => setRegisterForm({...registerForm, email: e.target.value})}
                          required
                        />
                      </div>
                      <div className="mb-3">
                        <label className="form-label">Role</label>
                        <select
                          className="form-select"
                          value={registerForm.role}
                          onChange={(e) => setRegisterForm({...registerForm, role: e.target.value})}
                        >
                          <option value="user">Regular User</option>
                          <option value="librarian">Librarian</option>
                          <option value="admin">Administrator</option>
                        </select>
                        <small className="text-muted">Note: Only admins can create admin/librarian accounts in production</small>
                      </div>
                      <div className="mb-3">
                        <label className="form-label">Password</label>
                        <input
                          type="password"
                          className="form-control"
                          value={registerForm.password}
                          onChange={(e) => setRegisterForm({...registerForm, password: e.target.value})}
                          required
                        />
                      </div>
                      <div className="mb-3">
                        <label className="form-label">Confirm Password</label>
                        <input
                          type="password"
                          className="form-control"
                          value={registerForm.confirmPassword}
                          onChange={(e) => setRegisterForm({...registerForm, confirmPassword: e.target.value})}
                          required
                        />
                      </div>
                      <button 
                        type="submit" 
                        className="btn btn-success w-100"
                        disabled={loading}
                      >
                        {loading ? 'Registering...' : 'Register'}
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Render main application based on user role
  return (
    <div className="container-fluid">
      {/* Navigation */}
      <nav className="navbar navbar-expand-lg navbar-dark bg-dark mb-4">
        <div className="container-fluid">
          <span className="navbar-brand">Library Management System</span>
          
          <div className="d-flex align-items-center">
            <span className="navbar-text me-3">
              Welcome, <strong>{currentUser.username}</strong> 
              <span className="badge bg-info ms-2">{currentUser.role.toUpperCase()}</span>
            </span>
            
            <div className="btn-group">
              <button 
                className="btn btn-outline-light btn-sm"
                onClick={handleLogout}
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="container">
        {/* Messages */}
        {error && <div className="alert alert-danger">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        {/* Dashboard Stats (Admin/Librarian) */}
        {(currentUser.role === 'admin' || currentUser.role === 'librarian') && dashboardStats && (
          <div className="row mb-4">
            <div className="col-12">
              <h3 className="mb-3">Dashboard</h3>
              <div className="row">
                <div className="col-md-3 mb-3">
                  <div className="card text-white bg-primary">
                    <div className="card-body">
                      <h5 className="card-title">Total Books</h5>
                      <h2>{dashboardStats.books.total}</h2>
                    </div>
                  </div>
                </div>
                <div className="col-md-3 mb-3">
                  <div className="card text-white bg-success">
                    <div className="card-body">
                      <h5 className="card-title">Available</h5>
                      <h2>{dashboardStats.books.available}</h2>
                    </div>
                  </div>
                </div>
                <div className="col-md-3 mb-3">
                  <div className="card text-white bg-warning">
                    <div className="card-body">
                      <h5 className="card-title">Borrowed</h5>
                      <h2>{dashboardStats.books.borrowed}</h2>
                    </div>
                  </div>
                </div>
                <div className="col-md-3 mb-3">
                  <div className="card text-white bg-info">
                    <div className="card-body">
                      <h5 className="card-title">Total Users</h5>
                      <h2>{dashboardStats.users.total}</h2>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Book Management Section (Admin/Librarian) */}
        {(currentUser.role === 'admin' || currentUser.role === 'librarian') && (
          <>
            <div className="card mb-4 shadow" id="books-section">
              <div className="card-header bg-primary text-white d-flex justify-content-between align-items-center">
                <h5 className="mb-0">Manage Books</h5>
                <span className="badge bg-light text-dark">
                  {allBooks.length} books total
                </span>
              </div>
              <div className="card-body">
                {/* Add/Edit Book Form */}
                <div className="mb-4">
                  <h6>{editingBook ? 'Edit Book' : 'Add New Book'}</h6>
                  <form onSubmit={handleBookSubmit}>
                    <div className="row">
                      <div className="col-md-5 mb-3">
                        <input
                          type="text"
                          className="form-control"
                          value={bookForm.title}
                          onChange={(e) => setBookForm({...bookForm, title: e.target.value})}
                          placeholder="Book Title *"
                          required
                        />
                      </div>
                      <div className="col-md-5 mb-3">
                        <input
                          type="text"
                          className="form-control"
                          value={bookForm.author}
                          onChange={(e) => setBookForm({...bookForm, author: e.target.value})}
                          placeholder="Author *"
                          required
                        />
                      </div>
                      <div className="col-md-2 mb-3 d-flex">
                        <button 
                          type="submit" 
                          className="btn btn-primary me-2"
                          disabled={loading}
                        >
                          {loading ? 'Saving...' : (editingBook ? 'Update' : 'Add')}
                        </button>
                        {editingBook && (
                          <button 
                            type="button" 
                            className="btn btn-secondary"
                            onClick={handleCancelEdit}
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="row">
                      <div className="col-md-3 mb-3">
                        <input
                          type="number"
                          className="form-control"
                          value={bookForm.year}
                          onChange={(e) => setBookForm({...bookForm, year: e.target.value})}
                          placeholder="Year"
                        />
                      </div>
                      <div className="col-md-3 mb-3">
                        <input
                          type="text"
                          className="form-control"
                          value={bookForm.genre}
                          onChange={(e) => setBookForm({...bookForm, genre: e.target.value})}
                          placeholder="Genre"
                        />
                      </div>
                    </div>
                  </form>
                </div>

                {/* All Books Table */}
                <div className="table-responsive">
                  <table className="table table-hover">
                    <thead>
                      <tr>
                        <th>Title</th>
                        <th>Author</th>
                        <th>Year</th>
                        <th>Genre</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allBooks.map(book => (
                        <tr key={book.id}>
                          <td>{book.title}</td>
                          <td>{book.author}</td>
                          <td>{book.year || '-'}</td>
                          <td>{book.genre || '-'}</td>
                          <td>
                            <span className={`badge ${book.status === 'available' ? 'bg-success' : 'bg-warning'}`}>
                              {book.status}
                            </span>
                            {book.currentBorrow && (
                              <div className="small text-muted">
                                Borrowed by: User #{book.currentBorrow.userId}
                              </div>
                            )}
                          </td>
                          <td>
                            <div className="btn-group btn-group-sm">
                              <button 
                                className="btn btn-warning"
                                onClick={() => handleEditBook(book)}
                              >
                                Edit
                              </button>
                              
                              {currentUser.role === 'admin' && (
                                <button 
                                  className="btn btn-danger"
                                  onClick={() => handleDeleteBook(book.id)}
                                  disabled={loading || book.status === 'borrowed'}
                                >
                                  Delete
                                </button>
                              )}
                              
                              {book.status === 'borrowed' ? (
                                <button 
                                  className="btn btn-success"
                                  onClick={() => handleReturnBook(book.id, book.title)}
                                  disabled={loading}
                                >
                                  Return
                                </button>
                              ) : (
                                <button 
                                  className="btn btn-primary"
                                  onClick={() => handleBorrowBook(book.id, book.title)}
                                  disabled={loading}
                                >
                                  Borrow
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Borrow Management (Admin/Librarian) */}
            <div className="card mb-4 shadow">
              <div className="card-header bg-warning text-dark">
                <h5 className="mb-0">Borrow Management</h5>
              </div>
              <div className="card-body">
                <div className="table-responsive">
                  <table className="table table-hover">
                    <thead>
                      <tr>
                        <th>Book</th>
                        <th>User</th>
                        <th>Borrowed Date</th>
                        <th>Due Date</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {borrows.map(borrow => (
                        <tr key={borrow.id}>
                          <td>{borrow.bookTitle}</td>
                          <td>{borrow.userName}</td>
                          <td>{new Date(borrow.borrowedAt).toLocaleDateString()}</td>
                          <td>{new Date(borrow.dueDate).toLocaleDateString()}</td>
                          <td>
                            <span className={`badge ${borrow.status === 'active' ? 'bg-primary' : 'bg-secondary'}`}>
                              {borrow.status}
                            </span>
                          </td>
                          <td>
                            {borrow.status === 'active' && (
                              <button 
                                className="btn btn-sm btn-success"
                                onClick={() => handleReturnBook(borrow.bookId, borrow.bookTitle)}
                                disabled={loading}
                              >
                                Mark Returned
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </>
        )}

        {/* User Management (Admin Only) */}
        {currentUser.role === 'admin' && (
          <div className="card mb-4 shadow">
            <div className="card-header bg-danger text-white">
              <h5 className="mb-0">User Management</h5>
            </div>
            <div className="card-body">
              <div className="table-responsive">
                <table className="table table-hover">
                  <thead>
                    <tr>
                      <th>Username</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Joined</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map(user => (
                      <tr key={user.id}>
                        <td>
                          {user.username}
                          {user.id === currentUser.id && (
                            <span className="badge bg-info ms-2">You</span>
                          )}
                        </td>
                        <td>{user.email}</td>
                        <td>
                          <select 
                            className="form-select form-select-sm"
                            value={user.role}
                            onChange={(e) => handleUpdateUserRole(user.id, e.target.value, user.username)}
                            disabled={user.id === currentUser.id}
                          >
                            <option value="user">User</option>
                            <option value="librarian">Librarian</option>
                            <option value="admin">Admin</option>
                          </select>
                        </td>
                        <td>{new Date(user.createdAt).toLocaleDateString()}</td>
                        <td>
                          <span className="badge bg-secondary">
                            ID: {user.id}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Regular User View - FIXED BORROWING SECTION */}
        <div className="row">
          {/* Available Books for Users */}
          <div className="col-md-8">
            <div className="card shadow mb-4">
              <div className="card-header bg-success text-white d-flex justify-content-between align-items-center">
                <h5 className="mb-0">
                  {currentUser.role === 'user' ? 'Available Books' : 'User View'}
                </h5>
                {currentUser.role === 'user' && (
                  <div className="form-check form-switch">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      id="showAllToggle"
                      checked={showAllBooks}
                      onChange={(e) => setShowAllBooks(e.target.checked)}
                    />
                    <label className="form-check-label" htmlFor="showAllToggle">
                      Show All Books
                    </label>
                  </div>
                )}
              </div>
              <div className="card-body">
                <div className="row">
                  {books.length === 0 ? (
                    <div className="col-12 text-center py-5">
                      <p className="text-muted">No books available at the moment.</p>
                    </div>
                  ) : (
                    books.map(book => (
                      <div key={book.id} className="col-md-6 mb-3">
                        <div className="card h-100">
                          <div className="card-body">
                            <h5 className="card-title">{book.title}</h5>
                            <h6 className="card-subtitle mb-2 text-muted">{book.author}</h6>
                            <p className="card-text">
                              {book.year && <span>Year: {book.year}<br /></span>}
                              {book.genre && <span>Genre: {book.genre}<br /></span>}
                              <span className={`badge ${book.status === 'available' ? 'bg-success' : 'bg-warning'}`}>
                                {book.status === 'available' ? 'Available' : 'Borrowed'}
                              </span>
                              {book.status === 'borrowed' && book.currentBorrow && (
                                <div className="mt-2">
                                  <small className="text-muted">
                                    Due: {new Date(book.currentBorrow.dueDate).toLocaleDateString()}
                                  </small>
                                </div>
                              )}
                            </p>
                          </div>
                          <div className="card-footer">
                            {book.status === 'available' ? (
                              <button 
                                className="btn btn-primary btn-sm"
                                onClick={() => handleBorrowBook(book.id, book.title)}
                                disabled={loading}
                              >
                                Borrow Book
                              </button>
                            ) : (
                              <div>
                                <button 
                                  className="btn btn-secondary btn-sm me-2"
                                  disabled
                                >
                                  Currently Borrowed
                                </button>
                                {book.borrowedBy === currentUser.id && (
                                  <span className="badge bg-info">Borrowed by You</span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
              <div className="card-footer">
                <button 
                  className="btn btn-outline-secondary btn-sm"
                  onClick={() => {
                    fetchBooks();
                    fetchUserBorrows();
                    setSuccess('Data refreshed!');
                  }}
                >
                  Refresh Books
                </button>
              </div>
            </div>
          </div>

          {/* User Borrows */}
          <div className="col-md-4">
            <div className="card shadow">
              <div className="card-header bg-info text-white">
                <h5 className="mb-0">My Borrows</h5>
              </div>
              <div className="card-body">
                {userBorrows.length === 0 ? (
                  <p className="text-muted">You haven't borrowed any books yet.</p>
                ) : (
                  <div className="list-group">
                    {userBorrows.map(borrow => (
                      <div key={borrow.id} className="list-group-item">
                        <h6 className="mb-1">{borrow.bookTitle}</h6>
                        <p className="mb-1 small">by {borrow.bookAuthor}</p>
                        <div className="d-flex justify-content-between">
                          <small>Due: {new Date(borrow.dueDate).toLocaleDateString()}</small>
                          <span className={`badge ${borrow.status === 'active' ? 'bg-warning' : 'bg-success'}`}>
                            {borrow.status}
                          </span>
                        </div>
                        {borrow.status === 'active' && (
                          <div className="mt-2">
                            <small className="text-danger">
                              Days remaining: {Math.ceil((new Date(borrow.dueDate) - new Date()) / (1000 * 60 * 60 * 24))}
                            </small>
                          </div>
                        )}
                        {borrow.status === 'active' && currentUser.role === 'user' && (
                          <div className="mt-2">
                            <small className="text-info">
                              Please return to librarian
                            </small>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                
                {/* User Info */}
                <div className="mt-4 pt-3 border-top">
                  <h6>Your Information</h6>
                  <ul className="list-unstyled">
                    <li><strong>Username:</strong> {currentUser.username}</li>
                    <li><strong>Email:</strong> {currentUser.email}</li>
                    <li><strong>Role:</strong> <span className="badge bg-info">{currentUser.role}</span></li>
                    <li>
                      <strong>Active Borrows:</strong> 
                      <span className="badge bg-warning ms-2">
                        {userBorrows.filter(b => b.status === 'active').length}
                      </span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-4 pt-3 border-top text-center text-muted small">
          <p>
            Library Management System • Role-Based Access Control • 
            Logged in as: {currentUser.username} ({currentUser.role})
          </p>
          <p className="mb-0">
            {currentUser.role === 'admin' && 'You have full administrator privileges'}
            {currentUser.role === 'librarian' && 'You have librarian privileges'}
            {currentUser.role === 'user' && 'You have regular user privileges'}
          </p>
        </div>
      </div>
    </div>
  );
};

export default App;