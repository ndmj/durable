export default class TestDurableObject {
    constructor() {
        this.counter = 0;
    }

    increment() {
        this.counter++;
    }

    getCounter() {
        return this.counter;
    }

    decrement() {
        this.counter--;
    }

    reset() {
        this.counter = 0;
    }
}