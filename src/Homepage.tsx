import React from 'react';
import { useNavigate } from 'react-router-dom';
import './Homepage.css';

const Homepage: React.FC = () => {
  const navigate = useNavigate();

  const exampleImages = [
    'crashout.png',
    'summerclass.png', 
    'grass.png',
    'belly.png',
    'matcha.png',
    'internship.png',
    'cursor.png'
  ];

  const handleOpenApp = () => {
    navigate('/editor');
  };

  return (
    <div className="homepage">
      <div className="homepage-container">
        <div className="background-images">
          {exampleImages.map((imageName, index) => (
            <div key={index} className="background-image">
              <img 
                src={`/examples/${imageName}`} 
                alt={`Background ${index + 1}`}
                className="bg-image"
              />
            </div>
          ))}
        </div>
        
        <div className="homepage-content">
          <h1 className="main-title">THE<br/>SUMMER I...<br/>GENERATOR</h1>
          <button 
            className="open-app-button" 
            onClick={handleOpenApp}
          >
            CREATE YOUR OWN
          </button>
        </div>
        
        <footer className="homepage-footer">
          <p>made with <span className="heart">♥</span> for team conrad</p>
        </footer>
      </div>
    </div>
  );
};

export default Homepage;
