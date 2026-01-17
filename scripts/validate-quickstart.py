#!/usr/bin/env python3
"""
Quickstart Validation Script - T231

Validates that the quickstart guide works correctly.
"""

import subprocess
import sys
import os
import time
import socket
import requests
from pathlib import Path
from typing import Tuple, List, Optional
import json


class QuickstartValidator:
    """Validates the quickstart setup process."""
    
    def __init__(self, project_root: str = None):
        self.project_root = Path(project_root) if project_root else Path.cwd()
        self.results: List[Tuple[str, bool, str]] = []
        self.backend_process = None
        self.frontend_process = None
    
    def add_result(self, check: str, passed: bool, message: str = ""):
        """Add a check result."""
        self.results.append((check, passed, message))
        status = "✅" if passed else "❌"
        print(f"{status} {check}: {message}")
    
    def check_prerequisites(self) -> bool:
        """Check that all prerequisites are installed."""
        print("\n📋 Checking Prerequisites...\n")
        
        # Check Node.js
        try:
            result = subprocess.run(
                ["node", "--version"],
                capture_output=True,
                text=True
            )
            version = result.stdout.strip()
            major = int(version.replace("v", "").split(".")[0])
            passed = major >= 18
            self.add_result(
                "Node.js version",
                passed,
                f"{version} (requires >= 18.x)"
            )
        except Exception as e:
            self.add_result("Node.js", False, f"Not found: {e}")
            return False
        
        # Check Python
        try:
            result = subprocess.run(
                [sys.executable, "--version"],
                capture_output=True,
                text=True
            )
            version = result.stdout.strip()
            parts = version.replace("Python ", "").split(".")
            major, minor = int(parts[0]), int(parts[1])
            passed = (major == 3 and minor >= 11) or major > 3
            self.add_result(
                "Python version",
                passed,
                f"{version} (requires >= 3.11)"
            )
        except Exception as e:
            self.add_result("Python", False, f"Not found: {e}")
            return False
        
        # Check npm
        try:
            result = subprocess.run(
                ["npm", "--version"],
                capture_output=True,
                text=True
            )
            self.add_result("npm", True, f"version {result.stdout.strip()}")
        except Exception:
            self.add_result("npm", False, "Not found")
            return False
        
        # Check pip
        try:
            result = subprocess.run(
                [sys.executable, "-m", "pip", "--version"],
                capture_output=True,
                text=True
            )
            self.add_result("pip", True, "Available")
        except Exception:
            self.add_result("pip", False, "Not found")
            return False
        
        # Check Docker (optional)
        try:
            result = subprocess.run(
                ["docker", "--version"],
                capture_output=True,
                text=True
            )
            self.add_result("Docker", True, f"{result.stdout.strip()}")
        except Exception:
            self.add_result("Docker", True, "Not installed (optional)")
        
        return True
    
    def check_project_structure(self) -> bool:
        """Check that project structure is correct."""
        print("\n📁 Checking Project Structure...\n")
        
        required_dirs = [
            "frontend",
            "backend",
            "shared",
            "specs",
        ]
        
        required_files = [
            "frontend/package.json",
            "backend/pyproject.toml",
            "docker-compose.yml",
            "README.md",
        ]
        
        all_passed = True
        
        for dir_name in required_dirs:
            path = self.project_root / dir_name
            exists = path.is_dir()
            self.add_result(f"Directory: {dir_name}", exists, "exists" if exists else "missing")
            all_passed = all_passed and exists
        
        for file_name in required_files:
            path = self.project_root / file_name
            exists = path.is_file()
            self.add_result(f"File: {file_name}", exists, "exists" if exists else "missing")
            all_passed = all_passed and exists
        
        return all_passed
    
    def check_environment_files(self) -> bool:
        """Check that environment files can be created."""
        print("\n⚙️ Checking Environment Configuration...\n")
        
        # Check for example env files
        env_examples = [
            ("backend/.env.example", "backend/.env"),
            ("frontend/.env.example", "frontend/.env.local"),
        ]
        
        for example, target in env_examples:
            example_path = self.project_root / example
            target_path = self.project_root / target
            
            if example_path.exists():
                self.add_result(f"Env template: {example}", True, "exists")
                
                # Create if doesn't exist
                if not target_path.exists():
                    try:
                        target_path.write_text(example_path.read_text())
                        self.add_result(f"Created: {target}", True, "from template")
                    except Exception as e:
                        self.add_result(f"Create: {target}", False, str(e))
                else:
                    self.add_result(f"Env file: {target}", True, "already exists")
            else:
                self.add_result(f"Env template: {example}", False, "missing")
        
        return True
    
    def check_frontend_dependencies(self) -> bool:
        """Check that frontend dependencies can be installed."""
        print("\n📦 Checking Frontend Dependencies...\n")
        
        frontend_path = self.project_root / "frontend"
        
        if not (frontend_path / "package.json").exists():
            self.add_result("Frontend package.json", False, "not found")
            return False
        
        # Check if node_modules exists
        if (frontend_path / "node_modules").exists():
            self.add_result("Frontend node_modules", True, "already installed")
            return True
        
        # Try to install
        try:
            result = subprocess.run(
                ["npm", "install"],
                cwd=frontend_path,
                capture_output=True,
                text=True,
                timeout=300  # 5 minute timeout
            )
            
            if result.returncode == 0:
                self.add_result("Frontend npm install", True, "completed")
                return True
            else:
                self.add_result("Frontend npm install", False, result.stderr[:200])
                return False
        except subprocess.TimeoutExpired:
            self.add_result("Frontend npm install", False, "timeout")
            return False
        except Exception as e:
            self.add_result("Frontend npm install", False, str(e))
            return False
    
    def check_backend_dependencies(self) -> bool:
        """Check that backend dependencies can be installed."""
        print("\n🐍 Checking Backend Dependencies...\n")
        
        backend_path = self.project_root / "backend"
        
        if not (backend_path / "pyproject.toml").exists():
            self.add_result("Backend pyproject.toml", False, "not found")
            return False
        
        # Check for requirements.txt or pyproject.toml
        try:
            if (backend_path / "requirements.txt").exists():
                result = subprocess.run(
                    [sys.executable, "-m", "pip", "install", "-r", "requirements.txt", "--quiet"],
                    cwd=backend_path,
                    capture_output=True,
                    text=True,
                    timeout=300
                )
            else:
                result = subprocess.run(
                    [sys.executable, "-m", "pip", "install", "-e", ".", "--quiet"],
                    cwd=backend_path,
                    capture_output=True,
                    text=True,
                    timeout=300
                )
            
            if result.returncode == 0:
                self.add_result("Backend dependencies", True, "installed")
                return True
            else:
                self.add_result("Backend dependencies", False, result.stderr[:200])
                return False
        except subprocess.TimeoutExpired:
            self.add_result("Backend dependencies", False, "timeout")
            return False
        except Exception as e:
            self.add_result("Backend dependencies", False, str(e))
            return False
    
    def check_port_available(self, port: int) -> bool:
        """Check if a port is available."""
        try:
            with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
                s.bind(("localhost", port))
                return True
        except OSError:
            return False
    
    def check_database_connection(self) -> bool:
        """Check database connectivity."""
        print("\n💾 Checking Database...\n")
        
        # Check if Docker is running PostgreSQL
        try:
            result = subprocess.run(
                ["docker", "ps", "--format", "{{.Names}}"],
                capture_output=True,
                text=True
            )
            
            containers = result.stdout.strip().split("\n")
            postgres_running = any("postgres" in c.lower() for c in containers)
            
            if postgres_running:
                self.add_result("PostgreSQL (Docker)", True, "running")
                return True
            else:
                self.add_result("PostgreSQL (Docker)", False, "not running")
                self.add_result("Suggestion", True, "Run: docker-compose up -d postgres")
                return False
        except Exception:
            self.add_result("Database check", True, "Docker not available, skipping")
            return True
    
    def generate_report(self) -> dict:
        """Generate a validation report."""
        passed = sum(1 for _, p, _ in self.results if p)
        failed = sum(1 for _, p, _ in self.results if not p)
        
        report = {
            "summary": {
                "passed": passed,
                "failed": failed,
                "total": passed + failed,
                "success_rate": f"{passed / (passed + failed) * 100:.1f}%"
            },
            "checks": [
                {"name": name, "passed": p, "message": msg}
                for name, p, msg in self.results
            ]
        }
        
        return report
    
    def run_full_validation(self) -> bool:
        """Run all validation checks."""
        print("=" * 60)
        print("🚀 TacWrite Genesis - Quickstart Validation")
        print("=" * 60)
        
        all_passed = True
        
        # Run checks
        all_passed = self.check_prerequisites() and all_passed
        all_passed = self.check_project_structure() and all_passed
        all_passed = self.check_environment_files() and all_passed
        # Optionally check dependencies (slow)
        # all_passed = self.check_frontend_dependencies() and all_passed
        # all_passed = self.check_backend_dependencies() and all_passed
        all_passed = self.check_database_connection() and all_passed
        
        # Generate report
        print("\n" + "=" * 60)
        print("📊 Validation Report")
        print("=" * 60)
        
        report = self.generate_report()
        
        print(f"\n✅ Passed: {report['summary']['passed']}")
        print(f"❌ Failed: {report['summary']['failed']}")
        print(f"📈 Success Rate: {report['summary']['success_rate']}")
        
        if all_passed:
            print("\n🎉 All checks passed! Ready to start development.")
            print("\nNext steps:")
            print("  1. cd backend && uvicorn src.main:app --reload")
            print("  2. cd frontend && npm run dev")
            print("  3. Open http://localhost:5173")
        else:
            print("\n⚠️ Some checks failed. Please address the issues above.")
        
        return all_passed


def main():
    """Main entry point."""
    import argparse
    
    parser = argparse.ArgumentParser(description="Validate TacWrite quickstart setup")
    parser.add_argument("--path", help="Project root path", default=None)
    parser.add_argument("--json", help="Output as JSON", action="store_true")
    
    args = parser.parse_args()
    
    validator = QuickstartValidator(args.path)
    success = validator.run_full_validation()
    
    if args.json:
        report = validator.generate_report()
        print(json.dumps(report, indent=2))
    
    sys.exit(0 if success else 1)


if __name__ == "__main__":
    main()
