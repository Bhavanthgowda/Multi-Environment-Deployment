
pipeline {
    agent any

    environment {
        IMAGE = "student-management:${BUILD_NUMBER}"
    }

    stages {

        stage('Checkout') {
            steps {
                echo 'Downloading project from GitHub...'
                checkout scm
            }
        }

        stage('Install Dependencies') {
            steps {
                bat 'npm install'
            }
        }

        stage('Build Docker Image') {
            steps {
                bat 'docker build -t %IMAGE% .'
            }
        }

        stage('Deploy DEV') {
            steps {
                echo 'Deploying to Development...'

                bat '''
                docker rm -f student-dev 2>NUL
                docker run -d --name student-dev -p 3001:3000 -e NODE_ENV=development -e "APP_NAME=Student Management DEV" %IMAGE%
                '''
            }
        }

        stage('Test DEV') {
    steps {
        echo 'Running Postman API tests on DEV...'
        bat 'npx newman run tests/student-api.json --env-var "baseUrl=http://localhost:3001"'
    }
}

        stage('Deploy TEST') {
            steps {
                echo 'Deploying to Testing...'

                bat '''
                docker rm -f student-test 2>NUL
                docker run -d --name student-test -p 3002:3000 -e NODE_ENV=test -e "APP_NAME=Student Management TEST" %IMAGE%
                '''
            }
        }

        stage('Test TEST') {
    steps {
        echo 'Running Postman API tests on TEST...'
        bat 'npx newman run tests/student-api.json --env-var "baseUrl=http://localhost:3002"'
    }
}

        stage('Production Approval') {
            steps {
                input message: 'DEV and TEST passed. Approve production deployment?',
                      ok: 'Approve Production'
            }
        }

        stage('Deploy PROD') {
            steps {
                echo 'Deploying to Production...'

                bat '''
                docker rm -f student-prod 2>NUL
                docker run -d --name student-prod -p 3003:3000 -e NODE_ENV=production -e "APP_NAME=Student Management PROD" %IMAGE%
                '''
            }
        }

       stage('Test PROD') {
    steps {
        echo 'Running Postman API tests on PROD...'
        bat 'npx newman run tests/student-api.json --env-var "baseUrl=http://localhost:3003"'
    }
}
    }

    post {
        success {
            echo 'All environments deployed successfully!'
        }

        failure {
            echo 'Pipeline failed. Check Jenkins console output.'
        }
    }
}
