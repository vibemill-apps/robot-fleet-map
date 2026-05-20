import os
from datetime import datetime
from flask import Flask, render_template, jsonify, request
from flask_sqlalchemy import SQLAlchemy

app = Flask(__name__)
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'dev-secret-key')
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///robots.db'
db = SQLAlchemy(app)

# Model
class Robot(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    lat = db.Column(db.Float, nullable=False)
    lng = db.Column(db.Float, nullable=False)
    battery = db.Column(db.Integer, default=100)  # 0-100
    status = db.Column(db.String(20), default='active')  # active, idle, charging
    category = db.Column(db.String(50), default='Delivery')  # Delivery, Maintenance, Cleaning, Security
    route = db.Column(db.String(200), default='')
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'lat': self.lat,
            'lng': self.lng,
            'battery': self.battery,
            'status': self.status,
            'category': self.category,
            'route': self.route,
            'timestamp': self.timestamp.isoformat()
        }

# Seed data
with app.app_context():
    db.create_all()
    if Robot.query.count() == 0:
        seed = [
            Robot(name='Starship-42', lat=40.0072, lng=-90.0001, battery=87, status='active', category='Delivery', route='Dorm Row → Student Union'),
            Robot(name='Starship-73', lat=40.0085, lng=-89.9992, battery=62, status='active', category='Delivery', route='Library → Cafeteria'),
            Robot(name='Drone-M1', lat=40.0060, lng=-90.0015, battery=45, status='charging', category='Maintenance', route='Roof inspection #3'),
            Robot(name='PUDU-CC1', lat=40.0078, lng=-89.9980, battery=91, status='active', category='Cleaning', route='Science Hall corridor'),
            Robot(name='Spot-007', lat=40.0090, lng=-89.9970, battery=34, status='idle', category='Security', route='Parking lot patrol'),
            Robot(name='Drone-M2', lat=40.0065, lng=-90.0020, battery=72, status='active', category='Maintenance', route='Thermal scan: Quad'),
        ]
        db.session.add_all(seed)
        db.session.commit()

# Routes
@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/points')
def get_points():
    category = request.args.get('category')
    query = Robot.query
    if category:
        query = query.filter(Robot.category == category)
    robots = query.order_by(Robot.timestamp.desc()).all()
    return jsonify([r.to_dict() for r in robots])

@app.route('/api/telemetry', methods=['POST'])
def add_telemetry():
    data = request.get_json()
    if not data:
        return jsonify({'error': 'No JSON payload'}), 400
    required = ['name', 'lat', 'lng']
    for field in required:
        if field not in data:
            return jsonify({'error': f'Missing field: {field}'}), 400
    robot = Robot(
        name=data['name'],
        lat=data['lat'],
        lng=data['lng'],
        battery=data.get('battery', 100),
        status=data.get('status', 'active'),
        category=data.get('category', 'Delivery'),
        route=data.get('route', '')
    )
    db.session.add(robot)
    db.session.commit()
    return jsonify(robot.to_dict()), 201

if __name__ == '__main__':
    app.run(debug=True)
# works
# adjust
# good enough
# tweak
