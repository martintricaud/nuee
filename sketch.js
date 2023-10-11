paper.install(window);
var flockTrails;
var boidFlock;
var text;
var width = 640;
var height = 360;

function setup() {
    var p5Canvas = createCanvas(640, 360);
    $("#canvas").append(p5Canvas);

    // Create an empty project and a view for the canvas:
    paper.setup(p5Canvas);
    createP("Drag the mouse to generate new boids.");
    flockTrails = new FlockTrails();
    boidFlock = new Flock();
    // Add an initial set of boids into the system
}




function draw() {
    // Create an empty project and a view for the canvas:
    boidFlock.run();
}

// Add a new boid into the System
function mouseClicked() {
    boidFlock.addBoid(new Boid(mouseX, mouseY));
}

// The Nature of Code
// Daniel Shiffman
// http://natureofcode.com

// Flock object
// Does very little, simply manages the array of all the boids

function Flock() {
    // An array for all the boids
    this.boids = []; // Initialize the array

    this.run = function() {
        for (var i = 0; i < this.boids.length; i++) {
            this.boids[i].run(this.boids); // Passing the entire list of boids to each boid individually
        }
    }
    this.addBoid = function(b) {
        this.boids.push(b);
        //id of last boid added = length of boids array.
        b.id = this.boids.length;
    }

    this.killBoid = function(a) {
        //for all boids located after the recently killed boid in the array, decrement their id so that id matches their position within the array
        if (this.boids.length == 1) {
            this.boids.pop();
        } else {
            this.boids.splice(a, 1);
        }
    }
}

function FlockTrails() {
    // An array for all the boid trails
    var canvas = document.getElementById('defaultCanvas0');
    paper.setup(canvas);
    this.trails = []; // Initialize the flock trails
    this.run = function() {
        for (var i = 0; i < boidFlock.boids.length; i++) {
            this.trails.push(boidFlock.boids[i].trail);
        }
    }
    paper.view.draw();
}

// The Nature of Code
// Daniel Shiffman
// http://natureofcode.com

// Constructor for the Trail class
function Trail(p1, s) {
    this.path = new paper.Path();
    this.path.strokeColor = 'black';
    this.path.strokeWidth = s;
    this.path.add(p1);
    //this.trailField = new PheromoneField();
}

// Constructor for the PheromoneField class
function PheromoneField(type, base, apex, mid, decay) {
    //type = type of pheromone, int.
    //params=coordinates of the control points of the field, float array
    this.type = type;
    this.base = base;
    this.apex = apex;
    this.mid = mid;
    this.field = new paper.Path(base, mid, apex);
    this.decay = decay; //decay rate of the pheromone as a function of time

    // this.updateField = function() {
    //
    // }
}

// Boid class
// Methods for Separation, Cohesion, Alignment added
function Boid(x, y) {
    this.acceleration = createVector(0, 0);
    this.velocity = createVector(random(-1, 1), random(-1, 1));
    this.position = createVector(x, y);
    this.r = 3.0;
    this.maxspeed = 3; // Maximum speed
    this.maxforce = 0.05; // Maximum steering force
    this.size = random(1, 10);
    this.id = -1;

    var firstPoint = new paper.Point(0, -30);
    var midPoint = new paper.Point(100, 100);
    var midHandleIn = new paper.Point(-5, 0);
    var midHandleOut = new paper.Point(5, 0);
    var lastPoint = new paper.Point(200, 0);
    var handleOut = new paper.Point(4, 0);
    var handleIn = new paper.Point(-4, 0);
    var base = new paper.Segment(firstPoint, null, handleOut);
    var mid = new paper.Segment(midPoint, midHandleIn, midHandleOut);
    var apex = new paper.Segment(lastPoint, handleIn, null);
    var type = 1;
    var decay = 1;
    this.localField = new PheromoneField(type, base, apex, mid, decay);
    this.trail = new Trail(this.position, this.size);


    //this.pheromoneField = new PheromoneField(type, params, decay) *from Boid arguments*;
    //this.color = color *from Boid arguments*;
    //this.size = size *from Boid arguments*;
    //this.path = new Path({
    //     strokeColor: this.color,
    //     strokeWidth: this.size,
    // });
    //this.trail = new Trail(this.path,this.pheromoneField);


    this.run = function(boids) {
        this.flock(boids);
        this.update();
        this.updateTrail();
        this.borders(boids);
        this.render();
    }

    this.applyForce = function(force) {
        // We could add mass here if we want A = F / M
        this.acceleration.add(force);
    }

    // We accumulate a new acceleration each time based on three rules
    this.flock = function(boids) {
        var sep = this.separate(boids); // Separation
        var ali = this.align(boids); // Alignment
        var coh = this.cohesion(boids); // Cohesion
        // Arbitrarily weight these forces
        sep.mult(1.5);
        ali.mult(1.0);
        coh.mult(1.0);
        // Add the force vectors to acceleration
        this.applyForce(sep);
        this.applyForce(ali);
        this.applyForce(coh);
    }

    // Method to update location
    this.update = function() {
        // Update velocity
        this.velocity.add(this.acceleration);
        // Limit speed
        this.velocity.limit(this.maxspeed);
        this.position.add(this.velocity);
        // Reset accelertion to 0 each cycle
        this.acceleration.mult(0);
    }

    // A method that calculates and applies a steering force towards a target
    // STEER = DESIRED MINUS VELOCITY
    this.seek = function(target) {
        var desired = p5.Vector.sub(target, this.position); // A vector pointing from the location to the target
        // Normalize desired and scale to maximum speed
        desired.normalize();
        desired.mult(this.maxspeed);
        // Steering = Desired minus Velocity
        var steer = p5.Vector.sub(desired, this.velocity);
        steer.limit(this.maxforce); // Limit to maximum steering force
        return steer;
    }

    this.render = function() {
        // Draw a triangle rotated in the direction of velocity
        var theta = this.velocity.heading() + radians(90);
        fill(127);
        noFill();
        noStroke();
        push();
        translate(this.position.x, this.position.y);
        rotate(theta);
        beginShape();
        vertex(0, -this.r * 2);
        vertex(-this.r, this.r * 2);
        vertex(this.r, this.r * 2);
        endShape(CLOSE);
        pop();
        fill(204, 102, 0);
        var path = this.trail.path;
        var lastPoint = path.getPointAt(path.length);
        ellipse(lastPoint.x, lastPoint.y, this.size, this.size / 2);
        fill(204, 102, 100, 0.4);
        ellipse(lastPoint.x, lastPoint.y, 40, 40);
        console.log(lastPoint);
    }

    // Wraparound
    this.borders = function(boids){
        for (var i = 0; i < boids.length; i++) {
            if (boids[i].position.x < -this.r || boids[i].position.y < -this.r || boids[i].position.x > width + boids[i].r || boids[i].position.y > height + this.r) {
                boidFlock.killBoid(i);
            }
        }
    }

    // Separation
    // Method checks for nearby boids and steers away
    this.separate = function(boids) {
        var desiredseparation = 25.0;
        var steer = createVector(0, 0);
        var count = 0;
        // For every boid in the system, check if it's too close
        for (var i = 0; i < boids.length; i++) {
            var d = p5.Vector.dist(this.position, boids[i].position);
            // If the distance is greater than 0 and less than an arbitrary amount (0 when you are yourself)
            if ((d > 0) && (d < desiredseparation)) {
                // Calculate vector pointing away from neighbor
                var diff = p5.Vector.sub(this.position, boids[i].position);
                diff.normalize();
                diff.div(d); // Weight by distance
                steer.add(diff);
                count++; // Keep track of how many
            }
        }
        // Average -- divide by how many
        if (count > 0) {
            steer.div(count);
        }

        // As long as the vector is greater than 0
        if (steer.mag() > 0) {
            // Implement Reynolds: Steering = Desired - Velocity
            steer.normalize();
            steer.mult(this.maxspeed);
            steer.sub(this.velocity);
            steer.limit(this.maxforce);
        }
        return steer;
    }

    // Alignment
    // For every nearby boid in the system, calculate the average velocity
    this.align = function(boids) {
        var neighbordist = 50;
        var sum = createVector(0, 0);
        var count = 0;
        for (var i = 0; i < boids.length; i++) {
            var d = p5.Vector.dist(this.position, boids[i].position);
            //console.log(boids[i].localField.field.apex)
            if ((d > 0) && (d < neighbordist)) {
                sum.add(boids[i].velocity);
                count++;
            }
            // if(d<boids[i].localField.apex.x){
            //     //find the the value of each boids'local pheromone field at the current boid's position
            //     var from = new Point(d, 0);
            //     var to = new Point(d, 1000);
            //     var perpendicular = new Path.Line(from, to);
            //     var intersection = boids[i].localField.field.getCrossing(perpendicular);
            //     var v = boids[i].localField.field.getTangeantAt(intersection.time)
            //     sum.add(v);
            //     console.log(v);
            //     count++
            // }
        }
        if (count > 0) {
            sum.div(count);
            sum.normalize();
            sum.mult(this.maxspeed);
            var steer = p5.Vector.sub(sum, this.velocity);
            steer.limit(this.maxforce);
            return steer;
        } else {
            return createVector(0, 0);
        }
    }

    // Cohesion
    // For the average location (i.e. center) of all nearby boids, calculate steering vector towards that location
    this.cohesion = function(boids) {
        var sum = createVector(0, 0); // Start with empty vector to accumulate all locations
        var neighbordist = 50;
        var count = 0;
        for (var i = 0; i < boids.length; i++) {
            var d = p5.Vector.dist(this.position, boids[i].position);
            if ((d > 0) && (d < neighbordist)) {
                sum.add(boids[i].position); // Add location
                count++;
            }
        }
        if (count > 0) {
            sum.div(count);
            return this.seek(sum); // Steer towards the location
        } else {
            return createVector(0, 0);
        }
    }

    this.updateTrail = function() {
            with(paper) {
                (this.trail.path).add(this.position);
                var path = this.trail.path;
                var lastPoint = path.getPointAt(path.length);
                (this.trail.path).simplify;

                // var a = this.acceleration;
                // var t = this.trail;
                // if (a.mag() = !0) {
                //     var anchor = new Point(this.position);
                //     var segment = new Segment(anchor, this.velocity, anchor + this.velocity);
                //     t.insert(1, segment);
                // }
            }
        }
        //pheromoneField=curve(segment1, segment2)
        //x1 y1 hx1 hy1 hx2 hy2 x2 y2
        //curve.insert(xi yi h1xi h1yi h2xi h2yi)
        //number of segments, magnitude of segment 1, magnitude of segment n.
}
