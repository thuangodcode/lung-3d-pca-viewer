"""
Production Server Starter with Waitress (Windows-friendly)
Waitress is a production-quality pure-Python WSGI server
"""

from waitress import serve
from app import app
import logging

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)

logger = logging.getLogger(__name__)

if __name__ == '__main__':
    host = '0.0.0.0'  # Listen on all interfaces
    port = 5000
    
    logger.info("=" * 60)
    logger.info("🚀 Starting Lung 3D Web Application - PRODUCTION MODE")
    logger.info("=" * 60)
    logger.info(f"Server: Waitress WSGI")
    logger.info(f"Host: {host}")
    logger.info(f"Port: {port}")
    logger.info(f"Local URL: http://localhost:{port}")
    logger.info(f"Network URL: http://YOUR_LOCAL_IP:{port}")
    logger.info("=" * 60)
    logger.info("🔒 Security: Ensure firewall allows port 5000")
    logger.info("🌐 Public Access: Use ngrok to expose to internet")
    logger.info("⚠️  Press Ctrl+C to stop the server")
    logger.info("=" * 60)
    
    try:
        # Serve with Waitress
        serve(
            app, 
            host=host, 
            port=port,
            threads=4,  # Handle 4 concurrent requests
            channel_timeout=120,  # 2 minutes timeout for large VTK files
            cleanup_interval=30,  # Cleanup every 30 seconds
            url_scheme='http'
        )
    except KeyboardInterrupt:
        logger.info("\n👋 Server stopped by user")
    except Exception as e:
        logger.error(f"❌ Server error: {e}")
        raise
